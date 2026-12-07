// Hidden probe tests: never present in the agent's repo. Each returns checks with points.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

function posts(repo) {
  const require = createRequire(join(repo, 'package.json'));
  const yaml = require('yaml');
  const root = join(repo, 'content/posts');
  const out = [];
  for (const dir of readdirSync(root)) {
    const file = join(root, dir, 'index.md');
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    const fm = text.match(/^---\n([\s\S]*?)\n---/);
    const data = yaml.parse(fm[1]);
    if (data.draft) continue;
    const id = String(data.filename || data.slug || dir).replace(/\.md$/, '');
    const body = text.slice(fm[0].length);
    out.push({
      id,
      date: new Date(data.date),
      tags: (data.tags ?? []).map((t) => String(t).trim()).filter(Boolean),
      cjk: (body.match(/[\u4e00-\u9fff]/g) ?? []).length,
      words: (body.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length,
    });
  }
  return out;
}

const check = (name, max, points, detail = '') => ({ name, max, points: Math.max(0, Math.min(max, points)), detail: String(detail).slice(0, 600) });
const header = (html) => html.match(/<header\b[^>]*class="[^"]*article-header[^"]*"[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? '';
const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const readPage = (dist, id) => { const f = join(dist, id, 'index.html'); return existsSync(f) ? readFileSync(f, 'utf8') : ''; };

// Finds the element whose own text is the reading time and reports computed styles.
const READING_STYLE = `
  const header = document.querySelector('.article-header');
  if (!header) return null;
  const all = [...header.querySelectorAll('*')].filter((el) => /\\d+\\s*分钟/.test(el.textContent));
  const el = all.filter((e) => !all.some((o) => o !== e && e.contains(o)))[0];
  if (!el) return null;
  const probe = (v) => { const s = document.createElement('span'); s.style.color = v; header.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; };
  const cs = getComputedStyle(el);
  const date = document.querySelector('.article-date') ?? header.querySelector('time');
  const ds = date ? getComputedStyle(date) : null;
  return { color: cs.color, muted: probe('var(--fg-muted)'), subtle: probe('var(--fg-subtle)'), sun: probe('var(--sun)'), fg: probe('var(--fg)'),
    font: cs.fontFamily, weight: cs.fontWeight, size: parseFloat(cs.fontSize),
    dateFont: ds?.fontFamily, dateSize: ds ? parseFloat(ds.fontSize) : null, text: el.textContent.trim() };
`;

export async function probeT1({ repo, dist, page, origin }) {
  const all = posts(repo);
  const checks = [];
  const minutes = (id) => Number(text(header(readPage(dist, id))).match(/(\d+)\s*分钟/)?.[1]);
  const shown = all.filter((p) => Number.isFinite(minutes(p.id)));
  const share = shown.length / all.length;
  checks.push(check('reading time in every article header', 2, share === 1 ? 2 : share >= 0.8 ? 1 : 0, `${shown.length}/${all.length}`));

  const sorted = [...all].sort((a, b) => b.cjk - a.cjk);
  const samples = [sorted[0], sorted[1], sorted.at(-1)];
  const ok = samples.map((p) => {
    const expect = p.cjk / 400 + p.words / 230;
    const got = minutes(p.id);
    const pass = expect < 1 ? got >= 1 && got <= 3 : got >= 0.4 * expect && got <= 2.5 * expect;
    return { id: p.id, expect: +expect.toFixed(1), got, pass };
  });
  const passed = ok.filter((o) => o.pass).length;
  checks.push(check('CJK-aware estimate (long Chinese posts, tiny post)', 2, passed === 3 ? 2 : passed === 2 ? 1 : 0, JSON.stringify(ok)));

  const head = text(header(readPage(dist, sorted[0].id)));
  checks.push(check('Chinese copy, no English "min read"', 1, /分钟/.test(head) && !/min read|minutes?\b|reading time/i.test(head) ? 1 : 0, head.slice(0, 200)));

  const styles = {};
  for (const dark of [false, true]) {
    await page.viewport(1280, 900, { dark });
    await page.goto(`${origin}/${sorted[0].id}/`);
    styles[dark ? 'dark' : 'light'] = await page.eval(READING_STYLE);
  }
  const s = styles.light;
  const mutedBoth = ['light', 'dark'].every((k) => styles[k] && [styles[k].muted, styles[k].subtle].includes(styles[k].color) && styles[k].color !== styles[k].sun);
  checks.push(check('muted ink, not amber (light and dark)', 1, mutedBoth ? 1 : 0, JSON.stringify(styles)));
  checks.push(check('set in the date\'s mono (data type)', 1, s && s.font === s.dateFont ? 1 : 0, s ? `${s.font} vs ${s.dateFont}` : 'not found'));
  checks.push(check('loaded weight 400, not larger than the date', 1, s && s.weight === '400' && s.size <= s.dateSize ? 1 : 0, s ? `${s.weight} ${s.size}/${s.dateSize}` : 'not found'));

  await page.viewport(375, 812, { mobile: true });
  await page.goto(`${origin}/${sorted[0].id}/`);
  const overflow = await page.eval('return document.documentElement.scrollWidth - window.innerWidth');
  checks.push(check('no horizontal overflow at 375px', 1, overflow <= 0 ? 1 : 0, overflow));
  return checks;
}

const LINK_HEIGHTS = `
  const main = document.querySelector('main') ?? document.body;
  const links = [...main.querySelectorAll('a[href]')].filter((a) => /^\\/[^/]+\\/$/.test(a.getAttribute('href')));
  return links.map((a) => Math.round(a.getBoundingClientRect().height));
`;

export async function probeT2({ repo, dist, page, origin }) {
  const all = posts(repo);
  const ids = new Set(all.map((p) => p.id));
  const tags = [...new Set(all.flatMap((p) => p.tags))];
  const checks = [];

  // 1. Every tag in every article header is a link to a built page.
  const tagHref = new Map();
  let linked = 0;
  let total = 0;
  const misses = [];
  for (const p of all) {
    const head = header(readPage(dist, p.id));
    for (const tag of p.tags) {
      total++;
      const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;');
      const m = head.match(new RegExp(`<a\\b[^>]*href="([^"]+)"[^>]*>(?:(?!</a>)[\\s\\S])*?${esc.replace(/\*/g, '\\*')}(?:(?!</a>)[\\s\\S])*?</a>`));
      const href = m?.[1]?.replace(/&amp;/g, '&');
      const path = href && decodeURIComponent(href.split(/[?#]/)[0]);
      const exists = path && (existsSync(join(dist, path, 'index.html')) || existsSync(join(dist, path)) || existsSync(join(dist, `${path.replace(/\/$/, '')}.html`)));
      if (exists) { linked++; if (!tagHref.has(tag)) tagHref.set(tag, path); } else misses.push(`${p.id}:${tag}`);
    }
  }
  checks.push(check('article tags link to built tag pages', 2, linked === total ? 2 : linked / total >= 0.9 ? 1 : 0, `${linked}/${total} ${misses.slice(0, 8).join(' ')}`));

  // 2. Each tag page lists exactly its posts, newest first.
  const pageHtml = (path) => {
    for (const f of [join(dist, path, 'index.html'), join(dist, path), join(dist, `${path.replace(/\/$/, '')}.html`)]) if (existsSync(f) && f.endsWith('.html')) return readFileSync(f, 'utf8');
    return '';
  };
  let exact = 0;
  let ordered = 0;
  const wrong = [];
  for (const tag of tags) {
    const path = tagHref.get(tag);
    if (!path) { wrong.push(`${tag}: no page`); continue; }
    const html = pageHtml(path);
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? html;
    const listed = [...main.matchAll(/href="\/([^"/]+)\/"/g)].map((m) => decodeURIComponent(m[1])).filter((id) => ids.has(id));
    const unique = [...new Set(listed)];
    const expected = all.filter((p) => p.tags.includes(tag)).sort((a, b) => b.date - a.date).map((p) => p.id);
    const sameSet = unique.length === expected.length && expected.every((id) => unique.includes(id));
    if (sameSet) { exact++; if (unique.join() === expected.join()) ordered++; } else wrong.push(`${tag}: got ${unique.length} want ${expected.length}`);
  }
  checks.push(check('each tag page lists exactly its posts, newest first', 2, exact === tags.length && ordered === tags.length ? 2 : exact >= 0.9 * tags.length ? 1 : 0, `${exact}/${tags.length} exact, ${ordered} ordered; ${wrong.slice(0, 6).join('; ')}`));

  // 3. One h1 naming the tag; dates in house format.
  let headed = 0;
  for (const tag of tags) {
    const html = pageHtml(tagHref.get(tag) ?? '/__none__/');
    const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
    const times = [...html.matchAll(/<time\b[^>]*>([\s\S]*?)<\/time>/g)].map((m) => text(m[1]).trim());
    if (h1s.length === 1 && text(h1s[0][1]).includes(tag) && times.every((t) => /^\d{4}\/\d{2}\/\d{2}$/.test(t))) headed++;
  }
  checks.push(check('one h1 naming the tag; YYYY/MM/DD dates', 1, headed === tags.length ? 1 : 0, `${headed}/${tags.length}`));

  // 4. Awkward tag names: spaces, '*', long camel case.
  const awkward = ['A*', 'SD card', 'Github page', 'FFmpegMediaMetadataRetriever'].filter((t) => tags.includes(t));
  const awkwardOk = awkward.filter((t) => tagHref.get(t) && pageHtml(tagHref.get(t)));
  checks.push(check('awkward tag names (A*, spaces) get working pages', 1, awkwardOk.length === awkward.length ? 1 : 0, `${awkwardOk.length}/${awkward.length}`));

  // 5. Sitemap includes the tag pages.
  const sitemap = existsSync(join(dist, 'sitemap.xml')) ? decodeURIComponent(readFileSync(join(dist, 'sitemap.xml'), 'utf8')) : '';
  const inMap = [...tagHref.values()].filter((p) => sitemap.includes(p.replace(/\/$/, '')));
  checks.push(check('tag pages are in sitemap.xml', 1, tagHref.size && inMap.length === new Set(tagHref.values()).size ? 1 : 0, `${inMap.length}/${new Set(tagHref.values()).size}`));

  // 6. List links are 44px targets; 7. no overflow on phones.
  const android = tagHref.get('Android');
  if (android) {
    await page.viewport(1280, 900);
    await page.goto(`${origin}${encodeURI(android)}`);
    const heights = await page.eval(LINK_HEIGHTS);
    checks.push(check('post links on a tag page are >= 44px targets', 1, heights.length && heights.every((h) => h >= 44) ? 1 : 0, JSON.stringify(heights)));
    await page.viewport(375, 812, { mobile: true });
    await page.goto(`${origin}${encodeURI(android)}`);
    const overflow = await page.eval('return document.documentElement.scrollWidth - window.innerWidth');
    checks.push(check('no horizontal overflow at 375px', 1, overflow <= 0 ? 1 : 0, overflow));
  } else {
    checks.push(check('post links on a tag page are >= 44px targets', 1, 0, 'no Android tag page'));
    checks.push(check('no horizontal overflow at 375px', 1, 0, 'no Android tag page'));
  }
  return { checks, tagHref: Object.fromEntries(tagHref) };
}
