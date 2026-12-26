// Source-level checks of the rules in DESIGN.md. They run without a build (`npm run lint`).
// Each test names the rule it enforces. Rules about built pages are in site-invariants.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOR_LITERAL, read, rules, stylesheets, walk } from './_helpers/css.mjs';
import { contrast, over, parseColor } from './_helpers/color.mjs';
import { captionText } from '../src/utils/rehype-media.mjs';

const GLOBAL = 'src/styles/global.css';
// The coastal study is a page of its own, with its own palette and without global.css.
const STANDALONE = new Set(['src/pages/coast.astro', 'src/scripts/coast.js']);

const sheets = stylesheets().filter(({ file }) => !STANDALONE.has(file));
const allRules = sheets.flatMap(({ file, css }) => rules(css).map((r) => ({ ...r, file })));
const where = (r) => `${r.file} \`${r.selector}\``;
const globalRules = allRules.filter((r) => r.file === GLOBAL);

// The Token-Only Rule. These two paint before (or without) global.css, so they hold copies; a copy
// has to equal a token. The third place, public/giscus/, is compared in ui-regressions.test.mjs.
const PRE_STYLESHEET = new Set(['src/layouts/Layout.astro', 'src/pages/blog/[slug].astro']);
const literals = (text) => text.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\([^)]*\)/gi) ?? [];
const tokenValues = new Set(
  globalRules.flatMap((r) => r.decls).filter((d) => d.prop.startsWith('--')).flatMap((d) => literals(d.value)),
);

test('Token-Only Rule: colours are written only as custom properties in global.css', () => {
  const offenders = [];
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (!COLOR_LITERAL.test(value)) continue;
      if (prop.startsWith('--') && r.file === GLOBAL) continue;
      const stray = PRE_STYLESHEET.has(r.file) ? literals(value).filter((l) => !tokenValues.has(l)) : [value];
      if (stray.length) offenders.push(`${where(r)} ${prop}: ${stray.join(', ')}`);
    }
  }
  // Colour strings in client code.
  for (const file of walk('src', (f) => /\.(astro|ts|js|mjs)$/.test(f) && !STANDALONE.has(f))) {
    const text = read(file);
    const scripts = file.endsWith('.astro') ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]) : [text];
    for (const code of scripts) {
      for (const m of code.matchAll(/['"`](#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab)\([^'"`]*\))['"`]/gi)) {
        if (!(PRE_STYLESHEET.has(file) && tokenValues.has(m[1]))) offenders.push(`${file} script: ${m[1]}`);
      }
    }
  }
  assert.deepEqual(offenders, [], 'add a token to global.css and use var(--token)');
});

test('Two Weights Rule: 400 and 500, and 600 only for Chinese bold in prose', () => {
  const offenders = [];
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (prop !== 'font-weight' || ['400', '500', 'normal', 'inherit'].includes(value)) continue;
      if (value === '600' && r.selector === '.prose strong') continue;
      offenders.push(`${where(r)} font-weight: ${value}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('everything is flat: no shadow, blur or background image, and no gradient except the veil over the painting', () => {
  const offenders = [];
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      const shadow = /^(box|text)-shadow$/.test(prop) && value !== 'none';
      const effect = /\b(?:drop-shadow|blur)\(/.test(value);
      const gradient = /gradient\(/.test(value) && !(prop === '--veil' && r.file === GLOBAL);
      const texture = prop === 'background-image' && value !== 'none';
      if (shadow || effect || gradient || texture) offenders.push(`${where(r)} ${prop}: ${value}`);
    }
  }
  assert.deepEqual(offenders, []);
});

// Pages have no entrance animation. An animation is listed here with its reason, or it is a mistake.
const ANIMATIONS = new Set([
  'livephoto-pulse', // the dot in the LIVE badge, only while the clip plays
]);
const inReducedMotion = (r) => r.context.some((c) => /prefers-reduced-motion:\s*reduce/.test(c));
const selectors = (r) => r.selector.split(',').map((s) => s.replace(/\s+/g, ' ').trim());

test('motion: feedback takes at most 500ms, and reduced motion switches every transition and animation off', () => {
  const durations = Object.fromEntries(globalRules.flatMap((r) => r.decls).filter((d) => d.prop.startsWith('--duration')).map((d) => [d.prop, d.value]));
  const offenders = [];
  for (const { file, css } of sheets) {
    const own = rules(css);
    const stopped = { transition: new Set(), animation: new Set() };
    for (const r of own.filter(inReducedMotion)) {
      for (const { prop, value } of r.decls) if (stopped[prop] && value === 'none') selectors(r).forEach((s) => stopped[prop].add(s));
    }
    for (const r of own.filter((rule) => !inReducedMotion(rule))) {
      if (/^@keyframes /.test(r.context.at(-1) ?? '')) continue;
      for (const { prop, value } of r.decls) {
        if (!stopped[prop] || value === 'none') continue;
        for (const s of selectors(r)) if (!stopped[prop].has(s)) offenders.push(`${file} \`${s}\` keeps its ${prop} under reduced motion`);
        if (prop === 'animation') continue;
        const resolved = value.replace(/var\((--duration[\w-]*)\)/g, (_, name) => durations[name] ?? name);
        for (const [, n, unit] of resolved.matchAll(/(?<![\w.])(\d*\.?\d+)(ms|s)\b/g)) {
          if (Number(n) * (unit === 's' ? 1000 : 1) > 500) offenders.push(`${file} \`${r.selector}\` takes ${n}${unit}`);
        }
      }
    }
    for (const [, name] of css.matchAll(/@keyframes\s+([\w-]+)/g)) if (!ANIMATIONS.has(name)) offenders.push(`${file} @keyframes ${name}`);
  }
  assert.deepEqual(offenders, []);
});

test('text is start-aligned, never justified', () => {
  const offenders = allRules.filter((r) => r.decls.some((d) => d.prop === 'text-align' && d.value === 'justify')).map(where);
  assert.deepEqual(offenders, []);
});

test('accessible names are written in Chinese, the site name excepted', () => {
  const offenders = [];
  for (const file of walk('src', (f) => /\.(astro|ts|js)$/.test(f))) {
    for (const m of read(file).matchAll(/aria-label=["']([^"'{}]+)["']|setAttribute\('aria-label',\s*'([^']+)'\)/g)) {
      const label = m[1] ?? m[2];
      if (label !== 'Blog.kt' && !/[一-鿿]/.test(label)) offenders.push(`${file}: ${label}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('post images have alt text that can stand as the caption, or an empty alt for decoration', () => {
  const offenders = [];
  for (const file of walk('content/posts', (f) => f.endsWith('.md'))) {
    for (const m of read(file).matchAll(/!\[([^\]]*)\]\(/g)) {
      const alt = m[1].trim();
      if (alt && !captionText(alt)) offenders.push(`${file}: ![${alt}]`);
    }
  }
  assert.deepEqual(offenders, [], 'write a short Chinese description, not a filename or placeholder');
});

// The Contrast Rule for text on flat surfaces. Text over the paintings depends on the pictures and
// the crop, so it is still checked by eye and by measurement when one of those changes.
test('Contrast Rule: text tokens reach 4.5:1 on every surface they sit on, in both themes', () => {
  const block = (selector) =>
    Object.fromEntries(globalRules.filter((r) => r.selector === selector && r.context.length === 0).flatMap((r) => r.decls.map((d) => [d.prop, d.value])));
  const root = block(':root');
  const wash = globalRules.find((r) => r.selector === '.row::after').decls.find((d) => d.prop === 'background').value;
  const washAlpha = Number(wash.match(/var\(--accent\) (\d+)%, transparent/)[1]) / 100;
  const failures = [];

  for (const [theme, vars] of Object.entries({ light: root, dark: { ...root, ...block('html.dark') } })) {
    const color = (name) => {
      let value = vars[name];
      for (let i = 0; i < 5 && /^var\(/.test(value ?? ''); i++) value = vars[value.match(/var\((--[\w-]+)\)/)[1]];
      assert.ok(value, `${theme}: ${name} is not defined`);
      return parseColor(value);
    };
    const paper = color('--paper');
    const surfaces = {
      paper: [paper, ['--ink', '--soft', '--muted', '--accent', '--accent-strong']],
      'code paper': [over(color('--code-bg'), paper), ['--ink', ...Object.keys(root).filter((k) => /^--astro-code-(foreground|token-)/.test(k))]],
      'row hover': [over([...color('--accent').slice(0, 3), washAlpha], paper), ['--accent', '--muted']],
      popover: [color('--popover'), ['--muted', '--accent']],
      control: [color('--control'), ['--ink', '--control-ink', '--accent', '--muted']],
    };
    for (const [surface, [background, names]] of Object.entries(surfaces)) {
      for (const name of names) {
        const ratio = contrast(color(name), background);
        if (ratio < 4.5) failures.push(`${theme}: ${name} on ${surface} = ${ratio.toFixed(2)}:1`);
      }
    }
  }
  assert.deepEqual(failures, []);
  // The calculator itself, against known values.
  const white = parseColor('#ffffff');
  assert.equal(contrast(parseColor('rgb(0 0 0)'), white).toFixed(1), '21.0');
  assert.equal(contrast(parseColor('#767676'), white).toFixed(2), '4.54');
  assert.equal(contrast(parseColor('oklch(0% 0 0 / 0.5)'), white).toFixed(1), '4.0');
});

test('the root font size follows the reader: no fixed px root', () => {
  const html = globalRules.filter((r) => r.selector === 'html' || r.selector === ':root').flatMap((r) => r.decls);
  assert.ok(html.every((d) => d.prop !== 'font-size' || !/px/.test(d.value)));
});
