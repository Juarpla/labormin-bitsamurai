import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { decodeHTML } from 'entities';
import { isExpired, jobExpiration, jobPosting } from '../src/lib/job-policy.mjs';

const base = process.env.VERIFY_BASE ?? 'http://localhost:4321';
async function get(path, expected = 200) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, expected, path);
  return response.text();
}
const sitemap = await get('/sitemap-catalog.xml');
assert.match(await get('/sitemap-index.xml'), /<loc>https:\/\/labormin\.com\/sitemap-catalog\.xml<\/loc>/);
const urls = new Set([...sitemap.matchAll(/<loc>https:\/\/labormin\.com([^<]+)<\/loc>/g)].map(([, path]) => path));
const guides = [
  'formacion-minera-gratuita-economica-peru', 'verificar-oferta-remota-visa-salario',
  ...readdirSync('src/content/guides').filter(file => file.endsWith('.md')).map(file => file.slice(0, -3)),
];
assert.ok(guides.length >= 24, `Se requieren al menos 24 guías; hay ${guides.length}`);
function editorialBody(html) {
  const start = /<div\b[^>]*data-editorial-body[^>]*>/i.exec(html);
  if (!start) return;
  const content = html.slice(start.index + start[0].length);
  let depth = 1;
  for (const tag of content.matchAll(/<\/?div\b[^>]*>/gi)) {
    depth += tag[0].startsWith('</') ? -1 : 1;
    if (!depth) return content.slice(0, tag.index);
  }
}
for (const slug of guides) {
  const path = `/guias/${slug}/`;
  assert.ok(urls.has(path), `Guía fuera del sitemap: ${slug}`);
  const html = await get(path);
  assert.match(html, new RegExp(`href="https://labormin\\.com${path.replace(/\/$/, '/?')}"`));
  assert.ok(html.includes(`rel="canonical" href="https://labormin.com${path}"`), `Canónica distinta del sitemap: ${slug}`);
  assert.match(html, /<title>[^<]+<\/title>/, `Falta el título: ${slug}`);
  assert.match(html, /<meta name="description" content="[^\"]+"/, `Falta la descripción: ${slug}`);
  assert.doesNotMatch(html.match(/<meta\b[^>]*name="robots"[^>]*>/)?.[0] ?? '', /\b(?:noindex|none)\b/i, `Guía bloqueada: ${slug}`);
  assert.match(html, /<meta name="google-adsense-account" content="ca-pub-1972487168739114"/, `Editor ausente o distinto: ${slug}`);
  const body = editorialBody(html);
  assert.ok(body, `Falta el cuerpo editorial: ${slug}`);
  const words = decodeHTML(body.split(/<h3[^>]*>Fuentes consultadas<\/h3>/i)[0]
    .replace(/<span[^>]*role="tooltip"[^>]*>[\s\S]*?<\/span>\s*<\/span>/gi, ' ')
    .replace(/<(script|style|svg|nav)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .match(/\p{L}+(?:[-’']\p{L}+)*/gu)?.length ?? 0;
  assert.ok(words >= 1000, `${slug}: solo ${words} palabras editoriales; mínimo 1000`);
}
for (const query of ['?pagina=2', '?pagina=3', '?tema=herramientas']) {
  const html = await get(`/guias/${query}`);
  assert.ok(html.includes(`rel="canonical" href="https://labormin.com/guias/${query}"`), `Canónica del índice incorrecta: ${query}`);
}

const feed = JSON.parse(readFileSync('src/data/jobs.json', 'utf8')).jobs;
const exclude = JSON.parse(readFileSync('src/data/overrides.json', 'utf8')).exclude ?? {};
const active = feed.filter(job => !exclude[job.id] && !isExpired(job));
const activeSlugs = new Set(active.map(job => job.slug));
const activeBySlug = new Map(active.map(job => [job.slug, job]));
const archive = JSON.parse(readFileSync('src/data/jobs-archive.json', 'utf8'))
  .filter(entry => !activeSlugs.has(entry.slug));
const inactiveSlugs = new Set([...archive, ...feed.filter(job => !activeSlugs.has(job.slug))].map(entry => entry.slug));
for (const slug of inactiveSlugs) assert.ok(!urls.has(`/jobs/${slug}/`), `Vacante retirada en el sitemap: ${slug}`);
for (const job of active) assert.ok(urls.has(`/jobs/${job.slug}/`), job.slug);

for (const job of new Set([active[0], active.find(job => job.internship), active.find(job => jobPosting(job))].filter(Boolean))) {
  const html = await get(`/jobs/${job.slug}/`);
  assert.match(html, /data-application-guide/);
  assert.doesNotMatch(html, /adsbygoogle\.js|data-ad-slot=/);
  const schema = html.match(/<script type="application\/ld\+json">(\{[^<]+\})<\/script>/)?.[1];
  if (jobPosting(job)) assert.equal(JSON.parse(schema).validThrough, jobExpiration(job)?.date);
}
const removedExamples = [
  'consulting-advisers-asistente-de-seleccion-sector-minero-pe-ct-584efabb5434b1bb6',
  'minera-chinalco-practicante-de-desarrollo-de-sistemas-pe-nv-bmpe-1118436889',
].filter(slug => !activeSlugs.has(slug));
for (const slug of [...removedExamples, 'catalog-test-not-found']) {
  const html = await get(`/jobs/${slug}/`, 404);
  assert.match(html, /data-job-unavailable/);
  assert.match(html, /content="noindex, follow"/);
  assert.doesNotMatch(html, /adsbygoogle|data-ad-slot=|fundingchoicesmessages\.google\.com|"@type":"JobPosting"|data-job-clear-view|>\s*Postular(?:\s|<)/);
  assert.match(html, /href="\/jobs\/"[^>]*>Ver empleos vigentes/);
  assert.match(html, /href="\/practicas\/"[^>]*>Ver prácticas vigentes/);
}

const home = await get('/');
const adsEnabled = /adsbygoogle\.js/.test(home);
for (const route of ['/', '/jobs/', '/practicas/', '/archivo/']) {
  const html = route === '/' ? home : await get(route);
  for (const [, slug] of html.matchAll(/href="\/jobs\/([a-z0-9-]+)\/?"/g)) {
    assert.ok(activeSlugs.has(slug), `Enlace a vacante retirada en ${route}: ${slug}`);
  }
}
for (const [route, query] of [
  ['/jobs/', 'asistente de selección'],
  ['/practicas/', 'practicante de desarrollo de sistemas'],
]) {
  const html = await get(`${route}?q=${encodeURIComponent(query)}`);
  for (const slug of removedExamples) assert.ok(!html.includes(`/jobs/${slug}`), `Vacante retirada en la búsqueda: ${slug}`);
}
for (const route of ['/jobs/', '/practicas/', '/formacion/', '/eventos/', '/guias/', '/archivo/']) {
  const html = await get(route);
  assert.match(html, /<h1\b/);
  if (!adsEnabled) assert.doesNotMatch(html, /adsbygoogle\.js|data-ad-slot=/);
}
const first = await get('/formacion/');
const second = await get('/formacion/?pagina=2');
const records = html => [...html.matchAll(/class="formation-row" href="([^"]+)"/g)].map(([, path]) => path);
assert.equal(records(first).length, 12);
assert.equal(records(second).length, 12);
assert.ok(records(second).every(id => !records(first).includes(id)));
assert.doesNotMatch(first, /class="formation-details"/);
const seed = JSON.parse(readFileSync('src/data/training-programs.json', 'utf8'));
const pathFor = ({ center, slug }) => `/formacion/${center}/${slug}/`;
for (const program of seed.filter(row => row.reviewed)) assert.ok(urls.has(pathFor(program)), pathFor(program));
const basic = '/formacion/capacita-t/abc-digital/';
const campus = '/formacion/jose-carlos-mariategui/electronica-industrial/';
const electricity = '/formacion/promae-comas/instalaciones-electricas/';
const virtualCourses = records(await get('/formacion/?q=capacita&modalidad=virtual&costo=gratuito'));
assert.equal(virtualCourses.length, 12);
assert.ok(virtualCourses.every(path => path.startsWith('/formacion/capacita-t/')));
assert.equal(records(await get('/formacion/?q=capacita&virtual=0')).length, 0);
assert.ok(records(await get('/formacion/?q=instalaciones+electricas&departamento=Lima&modalidad=presencial&virtual=0')).includes(electricity));
const legacy = await fetch(base + '/formacion/?opcion=capacita-t', { redirect: 'manual' });
assert.equal(legacy.status, 301);
assert.equal(legacy.headers.get('location'), '/formacion/capacita-t/');
const center = await get('/formacion/capacita-t/');
assert.match(center, /data-training-detail="center"/);
assert.match(center, /Página 1 de \d+/);
assert.doesNotMatch(center, /src="https:\/\/www\.google\.com\/maps/);
for (const [path, location, reviewed] of [
  [campus, 'campus', true], [electricity, 'campus', true], [basic, 'virtual', false],
  ['/formacion/chalhuahuacho/explotacion-minera/', 'campus', true],
  ['/formacion/cetpro-juliaca/electronica-y-electricidad/', 'city', true],
  ['/formacion/cetpro-pisco-ica/', 'region', false],
]) {
  const html = await get(path);
  assert.equal(urls.has(path), reviewed, path);
  assert.equal(/content="noindex, follow"/.test(html), !reviewed, path);
  assert.ok(html.includes(`href="https://labormin.com${path}"`), path);
  assert.ok(html.includes(`data-training-location="${location}"`), path);
  assert.doesNotMatch(html, /adsbygoogle|data-ad-slot=|fundingchoicesmessages\.google\.com| src="https:\/\/www\.google\.com\/maps/);
  if (location === 'campus') assert.match(html, /<iframe[^>]+data-training-map-src="https:\/\/www\.google\.com\/maps/);
  else assert.doesNotMatch(html, /data-training-map-src="https:/);
  if (!html.includes('data-training-detail="program"')) continue;
  for (const [section, internships] of [['empleos', false], ['practicas', true]]) {
    const group = html.match(new RegExp(`data-training-vacancies="${section}">([\\s\\S]*?)<\\/section>`))?.[1];
    assert.ok(group, `${path}: ${section}`);
    const slugs = [...group.matchAll(/href="\/jobs\/([a-z0-9-]+)\/?"/g)].map(([, slug]) => slug);
    assert.ok(slugs.length <= 3);
    for (const slug of slugs) {
      assert.ok(activeSlugs.has(slug), `Formación enlaza una vacante retirada: ${slug}`);
      const job = activeBySlug.get(slug);
      assert.equal(Boolean(job.internship && job.country === 'PE'), internships);
    }
  }
}
for (const path of ['/formacion/no-existe/', '/formacion/capacita-t/no-existe/', '/formacion/capacita-t/abc-digital/otra/']) {
  const html = await get(path, 404);
  assert.match(html, /data-training-not-found/);
  assert.match(html, /content="noindex, follow"/);
  assert.doesNotMatch(html, /adsbygoogle|data-ad-slot=/);
}
assert.match(await get('/jobs/?q=zzzz-no-results'), /id="jobs-empty" class="mt-10"/);
await get('/guias/catalog-test-not-found/', 404);
console.log(`Catálogo HTTP: ${guides.length} guías, ${active.length} vacantes vigentes, fichas de formación, sitemap, paginación, anuncios y 404.`);
