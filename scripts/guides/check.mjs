import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { approvedSource, hash, markdownParts, policy, readGuides, reviewFile, validateArticle } from './content.mjs';

const args = process.argv.slice(2);
const base = args[0] === '--base' ? args[1] : undefined;
if (args.length && (!base || args.length !== 2)) throw Error('Uso: node scripts/guides/check.mjs [--base revisión]');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const guides = await readGuides();
const slugs = new Set(guides.map(guide => guide.slug));
slugs.add('verificar-oferta-remota-visa-salario');
for (const slug of policy.preservedSlugs) assert.ok(slugs.has(slug), `La guía ${slug} debe conservarse.`);
assert.equal(guides.find(guide => guide.slug === policy.formationSlug)?.title,
  'Dónde estudiar para minería con poco presupuesto en Perú', 'Conserva la identidad de la guía de formación económica.');

let checked = 0;
if (base) {
  // Compare against the PR base, including newly added guides from earlier merges.
  const originalFiles = git('ls-tree', '-r', '--name-only', base, '--', 'src/content/guides', 'src/content/guide-articles')
    .trim().split('\n').filter(path => path.endsWith('.md'));
  for (const path of originalFiles) assert.ok(guides.some(guide => guide.path === path), `No se puede retirar ni renombrar ${path}.`);
  const changed = new Set([
    ...git('diff', '--name-only', base, '--', 'src/content/guides', 'src/content/guide-articles').trim().split('\n'),
    ...git('ls-files', '--others', '--exclude-standard', '--', 'src/content/guides', 'src/content/guide-articles').trim().split('\n'),
  ]);
  for (const guide of guides.filter(guide => changed.has(guide.path))) {
    validateArticle(guide.markdown);
    const record = JSON.parse(await readFile(reviewFile(guide.slug), 'utf8'));
    assert.equal(record.slug, guide.slug);
    assert.equal(record.path, guide.path);
    assert.equal(record.contentHash, hash(guide.markdown), 'El texto cambió después de documentar la revisión. Actualiza su evidencia.');
    assert.equal(record.preparedAt, guide.updatedAt);
    assert.ok(record.sources.length && record.sources.every(source => approvedSource(source.url) &&
      source.excerpt?.trim().length >= 40 && source.checkedAt === record.preparedAt));
    if (originalFiles.includes(guide.path)) {
      const previous = markdownParts(git('show', `${base}:${guide.path}`));
      assert.equal(guide.title, previous.title, 'Conserva el título de la guía existente.');
      assert.notEqual(guide.body.trim(), previous.body.trim(), 'Una revisión debe mejorar contenido, además de la fecha.');
    }
    checked++;
  }
}
console.log(`Guías conservadas: ${slugs.size}. Propuestas con evidencia comprobada: ${checked}.`);
