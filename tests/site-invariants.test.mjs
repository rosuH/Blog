// Invariants every built page must hold, checked over the whole of dist/ (run after `npm run build`).
// They apply to pages that do not exist yet, so new pages inherit the rules without anyone
// having to read about them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const pages = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.html'))
  // /blog/<slug>/ pages are legacy-URL redirect stubs, not site pages.
  .filter((f) => !f.startsWith('blog/') && f !== 'coast/index.html');
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(join(dist, p), 'utf8')]));
const PAGE_KINDS = ['home', 'archive', 'article', 'page'];

test('dist has every page this suite expects to scan', () => {
  assert.ok(pages.length > 30, `found only ${pages.length} pages; run npm run build first`);
});

test('every visible date reads YYYY/MM/DD (MM/DD only under a pinned archive year)', () => {
  const offenders = [];
  for (const [page, text] of Object.entries(html)) {
    const allowed = page === 'archive/index.html' ? /^(\d{4}\/)?\d{2}\/\d{2}$/ : /^\d{4}\/\d{2}\/\d{2}$/;
    for (const m of text.matchAll(/<time\b([^>]*)>([\s\S]*?)<\/time>/g)) {
      const shown = m[2].replace(/<[^>]+>/g, '').trim();
      if (!allowed.test(shown)) offenders.push(`${page}: "${shown}"`);
      if (!/datetime="\d{4}-\d{2}-\d{2}/.test(m[1])) offenders.push(`${page}: <time> without an ISO datetime`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('every page has one h1, the skip link, the site footer and a masked scene band', () => {
  const offenders = [];
  for (const [page, text] of Object.entries(html)) {
    if ((text.match(/<h1\b/g) ?? []).length !== 1) offenders.push(`${page}: h1 count`);
    if (!/跳转到内容/.test(text)) offenders.push(`${page}: no skip link`);
    if (!/<footer class="site-footer/.test(text)) offenders.push(`${page}: no site footer`);
    const kind = text.match(/id="dither-scene"[^>]*data-page-kind="([^"]+)"/)?.[1];
    if (!PAGE_KINDS.includes(kind)) offenders.push(`${page}: data-page-kind=${kind}`);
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
  // Pages are found from the build, so a new route that forgets the sitemap fails here.
  const sitemap = decodeURIComponent(readFileSync(join(dist, 'sitemap.xml'), 'utf8'));
  const missing = pages
    .filter((p) => p !== '404.html' && !/<meta name="robots" content="noindex/.test(html[p]))
    .map((p) => `/${p.replace(/index\.html$/, '')}`)
    .filter((path) => !sitemap.includes(`${path}</loc>`));
  assert.deepEqual(missing, []);
});

test('exactly seven webfont files ship (six weights; JetBrains Mono in two subsets)', () => {
  // KaTeX ships its own fonts elsewhere; these are the site's Astro Fonts API files.
  const fonts = readdirSync(join(dist, '_astro', 'fonts')).filter((f) => f.endsWith('.woff2'));
  assert.equal(fonts.length, 7, fonts.join('\n'));
});
