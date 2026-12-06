import assert from 'node:assert/strict';
import test from 'node:test';
import { approvedSource, markdownParts, updateMarkdown, validateEvidence } from '../guides/content.mjs';
import { readSource } from '../guides/research.mjs';

const paragraph = 'Antes de matricularte, comprueba el costo completo del programa y qué documento recibirás al terminar los estudios.';
const original = `---\ntitle: Dónde estudiar para minería con poco presupuesto en Perú\n---\n## Compara opciones\n\n${paragraph}\n\n<figure class="editorial-figure"><svg></svg></figure>\n`;

test('guide improvements preserve their identity, headings and figures', () => {
  const improved = updateMarkdown(original, [{ before: paragraph, after: paragraph + ' Consulta la ficha oficial del programa.' }], '2026-12-06');
  assert.equal(markdownParts(improved).updatedAt, '2026-12-06');
  assert.equal(markdownParts(improved).title, markdownParts(original).title);
  assert.match(improved, /<figure class="editorial-figure">/);
  assert.throws(() => updateMarkdown(original, [{ before: original.split('---\n')[2], after: 'Eliminación' }], '2026-12-06'));
  assert.throws(() => updateMarkdown(original, [{ before: paragraph, after: paragraph }], '2026-12-06'));
});

test('guide evidence requires a short exact fragment in a consulted official source', () => {
  const source = { url: 'https://www.gob.pe/mtpe', title: 'MTPE', text: paragraph, checkedAt: '2026-12-06' };
  assert.equal(validateEvidence([{ url: source.url, excerpt: paragraph }], [source])[0].checkedAt, source.checkedAt);
  assert.throws(() => validateEvidence([{ url: source.url, excerpt: paragraph + ' Sin fuente.' }], [source]));
  assert.throws(() => validateEvidence([{ url: source.url, excerpt: paragraph }, { url: source.url, excerpt: paragraph }], [source]));
  for (const url of ['https://gob.pe.example.com', 'https://127.0.0.1', 'http://gob.pe', 'https://user@gob.pe', 'https://gob.pe:1234']) {
    assert.equal(approvedSource(url), false, url);
  }
});

test('source research stops at redirects outside the official source list', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/private' } });
  });
  assert.equal(await readSource('https://www.gob.pe/mtpe'), undefined);
  assert.equal(calls, 1);
});
