import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { z } from 'zod';
import policy from '../../src/data/guide-policy.json' with { type: 'json' };

export { policy };
export const hash = text => createHash('sha256').update(text).digest('hex');
export const reviewFile = slug => `src/data/guide-reviews/${slug}.json`;
export const groups = ['primer-empleo', 'formacion', 'evaluar', 'herramientas', 'especialidades', 'carrera'];
export const icons = ['credential', 'materials', 'time', 'map', 'remote', 'cost', 'practice', 'travel', 'message'];
export const slugSchema = z.string().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export function approvedSource(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      policy.allowedSourceHosts.some(host => url.hostname === host || url.hostname.endsWith('.' + host));
  } catch { return false; }
}

export function markdownParts(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(markdown);
  if (!match) throw Error('Falta la cabecera Markdown.');
  const field = name => {
    const text = match[1].match(new RegExp(`^${name}: *(.*)$`, 'm'))?.[1]?.trim() ?? '';
    if (text.startsWith('"')) return JSON.parse(text);
    return text.replace(/^'|'$/g, '');
  };
  return { header: match[1], body: match[2], title: field('title'), description: field('description'),
    group: field('group'), icon: field('icon'), updatedAt: field('updatedAt') };
}

export async function readGuides() {
  const directories = ['src/content/guides', 'src/content/guide-articles'];
  const lists = await Promise.all(directories.map(async directory => Promise.all(
    (await readdir(directory)).filter(file => file.endsWith('.md')).map(async file => {
      const path = `${directory}/${file}`;
      const markdown = await readFile(path, 'utf8');
      return { path, slug: file.slice(0, -3), markdown, ...markdownParts(markdown) };
    }),
  )));
  return lists.flat();
}

export function updateMarkdown(original, replacements, date) {
  const { header, body } = markdownParts(original);
  let next = body;
  for (const { before, after } of replacements) {
    if (before === after || !before.trim() || next.split(before).length !== 2) {
      throw Error('Cada mejora debe reemplazar un fragmento existente y único.');
    }
    next = next.replace(before, () => after);
  }
  // Keep section anchors, illustrations and the reference list when editing.
  for (const element of body.matchAll(/<figure\b[\s\S]*?<\/figure>|<h[23]\b[^>]*>|^#{2,3} .+$/gm)) {
    if (!next.includes(element[0])) throw Error('La mejora debe conservar los apartados e ilustraciones existentes.');
  }
  if (next.length < body.length * 0.8) throw Error('La propuesta recorta demasiado contenido existente.');
  const metadata = /^updatedAt:/m.test(header)
    ? header.replace(/^updatedAt:.*$/m, `updatedAt: '${date}'`) : `${header}\nupdatedAt: '${date}'`;
  return `---\n${metadata}\n---\n${next}`;
}

export function validateArticle(markdown) {
  const article = markdownParts(markdown);
  if (!article.title || !article.description || !groups.includes(article.group) || !icons.includes(article.icon)) {
    throw Error('Metadatos de guía incompletos.');
  }
  z.iso.date().parse(article.updatedAt);
  const content = article.body.split(/^#{2,3} Fuentes consultadas/m)[0];
  const words = content.replace(/<[^>]*>/g, ' ').match(/\p{L}+(?:[-’']\p{L}+)*/gu)?.length ?? 0;
  if (words < 710) throw Error(`La guía necesita contenido completo. Se encontraron ${words} palabras.`);
  if (/<\/?(?:script|iframe|style|form|input)\b|on\w+\s*=|javascript:|data:/i.test(markdown)) {
    throw Error('La propuesta incluye contenido ejecutable o incrustaciones no admitidas.');
  }
  return article;
}

export function validateEvidence(evidence, sources) {
  if (!evidence.length) throw Error('Faltan fuentes verificadas para la propuesta.');
  const quotedWords = new Map();
  return evidence.map(item => {
    const source = sources.find(source => source.url === item.url);
    const excerpt = item.excerpt?.trim();
    const words = (quotedWords.get(item.url) ?? 0) + (excerpt?.split(/\s+/).length ?? 0);
    quotedWords.set(item.url, words);
    if (!source || !approvedSource(item.url) || !excerpt || excerpt.length < 40 || excerpt.length > 350 || words > 25 ||
        !source.text.includes(excerpt)) throw Error('Una evidencia no coincide con la fuente consultada.');
    return { url: source.url, title: source.title, checkedAt: source.checkedAt, excerpt };
  });
}
