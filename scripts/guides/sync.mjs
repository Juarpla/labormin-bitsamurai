import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { catalogWrangler, sqlText } from '../catalog/wrangler.mjs';
import { policy } from './content.mjs';

const args = process.argv.slice(2);
if (args.some(arg => !['--remote'].includes(arg))) throw Error('Uso: node scripts/guides/sync.mjs [--remote]');
const remote = args.includes('--remote');
const temp = mkdtempSync(join(tmpdir(), 'labormin-guide-sync-'));
const deployFile = '.wrangler/deploy/config.json';
const originalDeploy = existsSync(deployFile) ? readFileSync(deployFile, 'utf8') : null;
try {
  const out = join(temp, 'dist');
  const build = spawnSync('pnpm', ['astro', 'build', '--outDir', out], {
    env: { ...process.env, LABORMIN_EXPORT_CATALOG: '1' }, stdio: 'inherit',
  });
  if (build.error || build.status !== 0) throw build.error ?? Error('No se pudo preparar el respaldo de las guías.');
  const { guides } = JSON.parse(readFileSync(join(out, 'client', '_catalog-export.json'), 'utf8'));
  const expected = new Map(guides.map(row => [row.slug, JSON.stringify(row.payload)]));
  assert.equal(expected.size, guides.length);
  for (const slug of policy.preservedSlugs) assert.ok(expected.has(slug), `Falta la guía permanente ${slug}.`);
  assert.equal(guides.find(guide => guide.slug === policy.formationSlug)?.payload.visual, false,
    'La guía económica debe incluir el artículo completo como respaldo en D1.');

  const wrangler = catalogWrangler({ cwd: temp, remote });
  const before = wrangler.query('SELECT slug, position, metadata, payload FROM catalog_guides ORDER BY position, slug');
  // Retain D1-only guides and preserve the position of existing guides.
  const positions = new Map(before.map(row => [row.slug, row.position]));
  const old = new Map(before.map(row => [row.slug, row]));
  let lastPosition = Math.max(-1, ...positions.values());
  const statements = [];
  for (const row of guides) {
    const metadata = JSON.stringify(row.metadata);
    const payload = expected.get(row.slug);
    if (old.get(row.slug)?.metadata === metadata && old.get(row.slug)?.payload === payload) continue;
    const position = positions.get(row.slug) ?? ++lastPosition;
    statements.push(`INSERT INTO catalog_guides(slug,position,metadata,payload)
      VALUES(${sqlText(row.slug)},${position},${sqlText(metadata)},${sqlText(payload)})
      ON CONFLICT(slug) DO UPDATE SET metadata=excluded.metadata,payload=excluded.payload;`);
  }
  const now = new Date().toISOString();
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const revision = `${now}:${commit}`;
  // The file import is atomic. Updating the revision also invalidates cached listings.
  if (statements.length || !before.length) {
    const sql = join(temp, 'guides.sql');
    const updated = statements.length;
    statements.push(`INSERT INTO catalog_ready(name,imported_at,source_revision)
      VALUES('guides',${sqlText(now)},${sqlText(revision)}) ON CONFLICT(name)
      DO UPDATE SET imported_at=excluded.imported_at,source_revision=excluded.source_revision;`);
    writeFileSync(sql, statements.join('\n'), { mode: 0o600 });
    wrangler.apply(sql);
    console.log(`Guías creadas o actualizadas en D1: ${updated}.`);
  }
  const stored = wrangler.query('SELECT slug, payload FROM catalog_guides');
  const actual = new Map(stored.map(row => [row.slug, row.payload]));
  for (const [slug, payload] of expected) assert.equal(actual.get(slug), payload, `D1 no coincide con el respaldo para ${slug}.`);
  for (const row of before) assert.ok(actual.has(row.slug), `D1 perdió la guía ${row.slug}.`);
  const summary = `Guías sincronizadas y verificadas: ${expected.size}. Guías conservadas en D1: ${actual.size}. Commit: ${commit}.\n`;
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
} finally {
  if (existsSync(deployFile) && readFileSync(deployFile, 'utf8').includes(basename(temp))) {
    if (originalDeploy === null) rmSync(deployFile); else writeFileSync(deployFile, originalDeploy);
  }
  rmSync(temp, { recursive: true, force: true });
}
