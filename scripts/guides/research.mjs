import { createSign } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';
import { decodeHTML } from 'entities';
import { isExpired } from '../../src/lib/job-policy.mjs';
import { roleTopics, topicLabel } from '../../src/lib/job-matching.mjs';
import { approvedSource } from './content.mjs';

export async function applicantDemand(feed) {
  const counts = new Map();
  const now = new Date();
  for (const job of feed.jobs.filter(job => !isExpired(job, now))) {
    for (const topic of roleTopics(job).title) counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  const inferred = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 12)
    .map(([topic, count]) => ({ topic: topicLabel(topic) ?? topic, count, type: 'necesidad inferida de vacantes vigentes' }));
  const account = process.env.GSC_SERVICE_ACCOUNT_JSON;
  const site = process.env.GSC_SITE_URL;
  if (!account || !site) return { searches: [], inferred, note: 'Search Console sin configurar. No se atribuyen búsquedas a usuarios.' };
  try {
    const { client_email: email, private_key: key } = JSON.parse(account);
    const issuedAt = Math.floor(Date.now() / 1000);
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    const input = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: email,
      scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token',
      iat: issuedAt, exp: issuedAt + 3600 })}`;
    const signature = createSign('RSA-SHA256').update(input).sign(key, 'base64url');
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${input}.${signature}` }), signal: AbortSignal.timeout(10000),
    });
    if (!tokenResponse.ok) throw Error(`OAuth HTTP ${tokenResponse.status}`);
    const { access_token: token } = await tokenResponse.json();
    const end = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
    const start = new Date(Date.now() - 93 * 86400000).toISOString().slice(0, 10);
    const response = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: start, endDate: end, dimensions: ['query'], rowLimit: 200 }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw Error(`Search Console HTTP ${response.status}`);
    const { rows = [] } = await response.json();
    return { searches: rows.map(row => ({ query: row.keys[0], clicks: row.clicks, impressions: row.impressions })),
      inferred, note: `Consultas agregadas de Search Console del ${start} al ${end}.` };
  } catch (error) {
    console.warn(error.message);
    return { searches: [], inferred, note: 'Search Console falló. Se usaron necesidades inferidas de vacantes.' };
  }
}

export async function readSource(value) {
  let url = value;
  for (let redirect = 0; redirect < 4; redirect++) {
    if (!approvedSource(url) || /\.pdf(?:$|\?)/i.test(url)) return;
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(12000),
      headers: { 'User-Agent': 'Labormin-Guide-Research/1.0' } });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location) return;
      url = new URL(location, url).href;
      continue;
    }
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
      await response.body?.cancel();
      return;
    }
    const reader = response.body.getReader();
    let bytes = 0;
    const chunks = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 600000) return;
        chunks.push(value);
      }
    } finally { await reader.cancel(); }
    const html = Buffer.concat(chunks).toString('utf8');
    const title = decodeHTML(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? url).replace(/\s+/g, ' ').slice(0, 180);
    const text = decodeHTML(sanitizeHtml(html, { allowedTags: [], allowedAttributes: {},
      nonTextTags: ['script', 'style', 'nav', 'header', 'footer', 'noscript'] })).replace(/\s+/g, ' ').trim();
    if (text.length < 300) return;
    return { url, title, checkedAt: new Date().toISOString().slice(0, 10), text: text.slice(0, 16000) };
  }
}

export async function researchSources(queries, existingUrls) {
  const urls = [...existingUrls];
  const token = process.env.APIFY_TOKEN;
  if (token && queries.length) {
    try {
      const response = await fetch('https://api.apify.com/v2/acts/apify~google-search-scraper/run-sync-get-dataset-items?timeout=120', {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ queries: queries.slice(0, 2).join('\n'), countryCode: 'pe', languageCode: 'es',
          maxPagesPerQuery: 1, resultsPerPage: 5 }), signal: AbortSignal.timeout(125000),
      });
      if (!response.ok) throw Error(`Apify HTTP ${response.status}`);
      const hits = await response.json();
      urls.unshift(...hits.flatMap(hit => (hit.organicResults ?? []).map(result => result.url)).filter(approvedSource));
    } catch (error) { console.warn(`Búsqueda de fuentes: ${error.message}. Se consultarán enlaces oficiales existentes.`); }
  }
  const sources = [];
  // Bound fetches and keep data sent to the model small enough for every provider.
  const unique = [...new Set(urls)].filter(approvedSource).slice(0, 16);
  for (let offset = 0; offset < unique.length && sources.length < 6; offset += 4) {
    const results = await Promise.allSettled(unique.slice(offset, offset + 4).map(readSource));
    for (const result of results) if (result.status === 'fulfilled' && result.value &&
        !sources.some(source => source.url === result.value.url)) sources.push(result.value);
  }
  return sources.slice(0, 6);
}
