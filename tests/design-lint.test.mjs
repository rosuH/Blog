// Source-level design lints. They run without a build (`npm run lint`). If a design rule can be
// checked, it is checked here (or in site-invariants after a build), not written down as prose.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOR_LITERAL, read, rules, splitTop, stylesheets, walk } from './_helpers/css.mjs';
import { captionText } from '../src/utils/rehype-media.mjs';

const sheets = stylesheets();
const allRules = sheets.flatMap(({ file, css, inline }) => rules(css).map((r) => ({ ...r, file, inline })));
const where = (r) => `${r.file} \`${r.selector}\``;

// Places that paint before (or without) global.css. They may use colour literals, but only
// values that are already tokens in global.css, so the two can never drift apart.
const PRE_STYLESHEET = new Map([
  ['src/layouts/Layout.astro', 'critical <head>: first paint before the stylesheet loads'],
  ['src/pages/blog/[slug].astro', 'legacy-URL redirect stub; loads no stylesheet'],
  ['src/components/DitherScene.astro', 'canvas fill for the moon glyphs'],
]);
const tokenValues = new Set(
  rules(read('src/styles/global.css'))
    .flatMap((r) => r.decls)
    .filter((d) => d.prop.startsWith('--'))
    .flatMap((d) => d.value.match(/(?:oklch|rgba?)\([^)]*\)|#[0-9a-f]{3,8}\b/gi) ?? []),
);
const literals = (text) => text.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\([^)]*\)/gi) ?? [];

test('colours come from tokens: literals only in global.css custom-property definitions', () => {
  const offenders = [];
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (!COLOR_LITERAL.test(value)) continue;
      if (prop.startsWith('--') && r.file === 'src/styles/global.css') continue;
      const stray = PRE_STYLESHEET.has(r.file) ? literals(value).filter((l) => !tokenValues.has(l)) : [value];
      if (stray.length) offenders.push(`${where(r)} ${prop}: ${stray.join(', ')}`);
    }
  }
  // Colour strings in client code.
  for (const file of walk('src', (f) => /\.(astro|ts|js|mjs)$/.test(f))) {
    const text = read(file);
    const scripts = file.endsWith('.astro') ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]) : [text];
    for (const code of scripts) {
      for (const m of code.matchAll(/['"`](#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab)\([^'"`]*\))['"`]/gi)) {
        if (!(PRE_STYLESHEET.has(file) && tokenValues.has(m[1]))) offenders.push(`${file} script: ${m[1]}`);
      }
    }
  }
  assert.deepEqual(offenders, [], 'hard-coded colours; add a token to global.css and use var(--token)');
});

test('font weights are only the loaded ones, and 700 belongs to display h1s', () => {
  const offenders = [];
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (prop !== 'font-weight') continue;
      if (!['400', '600', '700', 'inherit', 'normal'].includes(value)) offenders.push(`${where(r)} font-weight: ${value}`);
      if (value === '700' && !/\bh1\b|title/.test(r.selector)) offenders.push(`${where(r)} 700 outside a display heading`);
    }
  }
  assert.deepEqual(offenders, []);
});

// Upper-right sun: every shadow falls down and/or left (x <= 0, y >= 0) and is never a
// zero-offset blurred glow. A zero-offset, zero-blur spread (a ring) is allowed.
function shadowProblems(value) {
  if (/^(none|inherit|initial|unset)$/.test(value)) return [];
  return splitTop(value, ',').flatMap((layer) => {
    const stripped = layer.replace(/\b(?:var|rgba?|hsla?|oklch|oklab|color-mix)\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ' ').replace(/#[0-9a-f]{3,8}\b|\binset\b|\b[a-z]+\b/gi, ' ');
    const lengths = stripped.trim().split(/\s+/).filter(Boolean).map((t) => parseFloat(t));
    if (lengths.length < 2 || lengths.some(Number.isNaN)) return [];
    const [x, y, blur = 0] = lengths;
    const problems = [];
    if (x > 0 || y < 0) problems.push(`"${layer}" falls up or right`);
    if (x === 0 && y === 0 && blur > 0) problems.push(`"${layer}" is a zero-offset glow`);
    return problems;
  });
}

test('shadows fall down and to the left, never as a glow', () => {
  const offenders = [];
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (/^(box-shadow|text-shadow)$|^--.*shadow/.test(prop)) offenders.push(...shadowProblems(value).map((p) => `${where(r)} ${p}`));
    }
  }
  assert.deepEqual(offenders, []);
  // The checker itself: these must be caught.
  assert.equal(shadowProblems('2px 4px 8px var(--x)').length, 1);
  assert.equal(shadowProblems('0 0 12px rgb(0 0 0 / 0.3)').length, 1);
  assert.equal(shadowProblems('-2px 5px 16px rgb(0 0 0 / 0.3)').length, 0);
});

test('an element gets a shadow or a hairline, never both', () => {
  const hasShadow = (d) => d.prop === 'box-shadow' && d.value !== 'none';
  const hasBorder = (d) => /^border(-(top|right|bottom|left))?$/.test(d.prop) && !/^(none|0)$/.test(d.value);
  const offenders = allRules.filter((r) => r.decls.some(hasShadow) && r.decls.some(hasBorder)).map(where);
  assert.deepEqual(offenders, []);
});

// Looping animations that may run indefinitely, each with its reason.
const INFINITE_ANIMATIONS = {
  // The Live Photo dot pulses only while the video plays (a few seconds), off under reduced motion.
  'livephoto-pulse': true,
};

test('motion: every animation has a reduced-motion off switch, runs under 5s, and loops only if sanctioned', () => {
  const offenders = [];
  for (const { file, css } of sheets) {
    if (!/@keyframes/.test(css)) continue;
    if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?animation:\s*none/.test(css)) offenders.push(`${file}: @keyframes without a reduced-motion "animation: none"`);
  }
  for (const r of allRules) {
    for (const { prop, value } of r.decls) {
      if (!/^animation(-duration|-iteration-count)?$/.test(prop) || value === 'none') continue;
      const name = value.match(/\b[a-z][a-z0-9-]*-[a-z0-9-]+\b/)?.[0];
      if (/\binfinite\b/.test(value) && !INFINITE_ANIMATIONS[name]) offenders.push(`${where(r)} loops forever: ${value}`);
      for (const [, n, unit] of value.matchAll(/\b(\d*\.?\d+)(ms|s)\b/g)) {
        if ((unit === 's' ? Number(n) * 1000 : Number(n)) > 5000) offenders.push(`${where(r)} runs over 5s: ${value}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('no eyebrows or kickers above headings', () => {
  const offenders = walk('src', (f) => /\.(astro|css|ts)$/.test(f)).filter((f) => /eyebrow|kicker/i.test(read(f)));
  assert.deepEqual(offenders, []);
});

test('no justified text anywhere', () => {
  const offenders = allRules.filter((r) => r.decls.some((d) => d.prop === 'text-align' && d.value === 'justify')).map(where);
  assert.deepEqual(offenders, []);
});

test('accessible names are written in Chinese', () => {
  const offenders = [];
  for (const file of walk('src', (f) => /\.(astro|ts|js)$/.test(f))) {
    const text = read(file);
    for (const m of text.matchAll(/aria-label=["']([^"'{}]+)["']|setAttribute\('aria-label',\s*'([^']+)'\)/g)) {
      const label = m[1] ?? m[2];
      if (!/[一-鿿]/.test(label)) offenders.push(`${file}: ${label}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('post images have alt text that can stand as the caption (or an empty alt for decoration)', () => {
  const offenders = [];
  for (const file of walk('content/posts', (f) => f.endsWith('.md'))) {
    for (const m of read(file).matchAll(/!\[([^\]]*)\]\(/g)) {
      const alt = m[1].trim();
      if (alt && !captionText(alt)) offenders.push(`${file}: ![${alt}]`);
    }
  }
  assert.deepEqual(offenders, [], 'write a short Chinese description, not a filename or placeholder');
});

// WCAG AA (4.5:1) for every text token on every paper it sits on, in each theme and time of day.
function oklchLuminance(css) {
  const [L, C, H] = css.match(/oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/).slice(1).map(Number);
  const l = L / 100;
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const R = clamp(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_);
  const G = clamp(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_);
  const B = clamp(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}
const contrast = (x, y) => {
  const [hi, lo] = [oklchLuminance(x), oklchLuminance(y)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};

test('text tokens meet WCAG AA (4.5:1) on paper and code paper, in every theme and time of day', () => {
  const tokenRules = rules(read('src/styles/global.css'));
  const block = (selector) => Object.fromEntries(tokenRules.filter((r) => r.selector === selector).flatMap((r) => r.decls.map((d) => [d.prop, d.value])));
  const root = block(':root');
  const themes = {
    light: root,
    morning: { ...root, ...block("html:not(.dark)[data-daytime='morning']") },
    dusk: { ...root, ...block("html:not(.dark)[data-daytime='dusk']") },
    dark: { ...root, ...block('html.dark') },
  };
  const resolve = (vars, name) => {
    let value = vars[name];
    for (let i = 0; value && /^var\(/.test(value) && i < 5; i++) value = vars[value.match(/var\((--[\w-]+)\)/)[1]];
    return value;
  };
  const failures = [];
  for (const [theme, vars] of Object.entries(themes)) {
    const pairs = [
      ...['--fg', '--fg-muted', '--fg-subtle', '--sun', '--sun-strong'].map((fg) => [fg, '--bg']),
      ...Object.keys(vars).filter((k) => /^--astro-code-(foreground|token-)/.test(k)).map((fg) => [fg, '--code-bg']),
    ];
    for (const [fg, bg] of pairs) {
      const [f, b] = [resolve(vars, fg), resolve(vars, bg)];
      if (!/^oklch/.test(f ?? '') || !/^oklch/.test(b ?? '')) continue;
      const ratio = contrast(f, b);
      if (ratio < 4.5) failures.push(`${theme}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(failures, []);
  assert.ok(contrast('oklch(54% 0.012 250)', 'oklch(97.2% 0.02 82)') > 4.5); // the tightest pair named in global.css
});

test('the root font size follows the reader (no fixed px root)', () => {
  const html = rules(read('src/styles/global.css')).filter((r) => r.selector === 'html').flatMap((r) => r.decls);
  assert.ok(html.every((d) => d.prop !== 'font-size' || !/px/.test(d.value)));
});
