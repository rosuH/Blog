// Rules every built page must hold, checked over the whole of dist/ (run after `npm run build`).
// Pages are found from the build, so a new page is covered without anyone adding it here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const pages = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.html'))
  // Not site pages: /blog/<slug>/ are redirects from old URLs; the coastal study stands alone.
  .filter((f) => !f.startsWith('blog/') && f !== 'coast/index.html');
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(join(dist, p), 'utf8')]));
const count = (text, pattern) => (text.match(pattern) ?? []).length;
const plain = (markup) => markup.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('dist has every page this suite expects to scan', () => {
  assert.ok(pages.length > 30, `found only ${pages.length} pages; run npm run build first`);
});

test('Date Rule: YYYY.MM.DD on an article, MM.DD in the archive, YYYY.MM in every other row', () => {
  const offenders = [];
  for (const [page, text] of Object.entries(html)) {
    for (const [, attrs, inner] of text.matchAll(/<time\b([^>]*)>([\s\S]*?)<\/time>/g)) {
      const iso = attrs.match(/datetime="(\d{4})-(\d{2})-(\d{2})/);
      if (!iso) {
        offenders.push(`${page}: <time> without an ISO datetime`);
        continue;
      }
      const [, year, month, day] = iso;
      const expected = /itemprop="datePublished"/.test(attrs) ? `${year}.${month}.${day}` : page === 'archive/index.html' ? `${month}.${day}` : `${year}.${month}`;
      if (plain(inner) !== expected) offenders.push(`${page}: "${plain(inner)}", expected "${expected}"`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('Facts Line Rule: the line above a title states date and length, count and span, or since when', () => {
  const FACTS = [/^\d{4}\.\d{2}\.\d{2} \/ \d+ 字$/, /^\d+ 篇 \/ \d{4}-\d{4}$/, /^WRITING \/ SINCE \d{4}$/];
  const lines = Object.entries(html).flatMap(([page, text]) => [...text.matchAll(/<p class="facts\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => [page, plain(m[1])]));
  assert.ok(lines.length > 30, `found only ${lines.length} facts lines`);
  assert.deepEqual(lines.filter(([, line]) => !FACTS.some((f) => f.test(line))), []);
});

test('every page has the skip link and one band of sea at each end', () => {
  const offenders = [];
  for (const [page, text] of Object.entries(html)) {
    if (!/<a [^>]*href="#main-content"[^>]*>跳转到内容<\/a>/.test(text) || !/id="main-content"/.test(text)) offenders.push(`${page}: skip link`);
    if (count(text, /<div class="sea-head\b[^>]*aria-hidden="true"/g) !== 1) offenders.push(`${page}: head band`);
    if (count(text, /<footer class="sea-foot\b/g) !== 1) offenders.push(`${page}: foot band`);
  }
  assert.deepEqual(offenders, []);
});

test('internal links and assets resolve to built files', () => {
  const missing = new Set();
  for (const [page, text] of Object.entries(html)) {
    for (const m of text.matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)) {
      const path = decodeURIComponent(m[1]);
      if (path.startsWith('//')) continue;
      const target = join(dist, path);
      const ok = existsSync(target) && (path.endsWith('/') ? existsSync(join(target, 'index.html')) : true);
      if (!ok && !existsSync(`${target}.html`)) missing.add(`${page} -> ${m[1]}`);
    }
  }
  assert.deepEqual([...missing], []);
});

test('every indexable page is in sitemap.xml', () => {
  const sitemap = decodeURIComponent(readFileSync(join(dist, 'sitemap.xml'), 'utf8'));
  const missing = pages
    .filter((p) => p !== '404.html' && !/<meta name="robots" content="noindex/.test(html[p]))
    .map((p) => `/${p.replace(/index\.html$/, '')}`)
    .filter((path) => !sitemap.includes(`${path}</loc>`));
  assert.deepEqual(missing, []);
});

test('two webfont files ship: IBM Plex Mono 400 and 500', () => {
  // KaTeX ships its own fonts elsewhere; these are the site's Astro Fonts API files.
  const fonts = readdirSync(join(dist, '_astro', 'fonts')).filter((f) => f.endsWith('.woff2'));
  assert.equal(fonts.length, 2, fonts.join('\n'));
});
