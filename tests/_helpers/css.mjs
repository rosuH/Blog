// A small CSS reader for source lints: enough to walk rules and declarations in
// global.css and Astro <style> blocks. Not a full parser; it handles comments,
// nested at-rules, and parentheses/quotes inside values.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

export const repoRoot = new URL('../..', import.meta.url).pathname;

export function walk(dir, filter = () => true) {
  return readdirSync(join(repoRoot, dir), { recursive: true })
    .map((file) => join(dir, String(file)))
    .filter(filter);
}

export function read(file) {
  return readFileSync(join(repoRoot, file), 'utf8');
}

// Every stylesheet in src/: global.css as a whole, and each <style> block of each .astro file.
export function stylesheets() {
  const sheets = [];
  for (const file of walk('src', (f) => /\.(astro|css)$/.test(f))) {
    const text = read(file);
    if (file.endsWith('.css')) {
      sheets.push({ file, css: text, inline: false });
      continue;
    }
    for (const match of text.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/g)) {
      sheets.push({ file, css: match[2], inline: /is:inline/.test(match[1]) });
    }
  }
  return sheets;
}

// Splits on a separator at depth 0 (outside parentheses and quotes).
export function splitTop(text, separator) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

// [{ selector, context: [enclosing at-rules], decls: [{ prop, value }] }]
export function rules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const stack = [];
  let buf = '';
  let quote = null;
  let depth = 0;
  for (const ch of clean) {
    if (quote) {
      buf += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === '{' && depth === 0) {
      // Text before a nested block may end with declarations; the selector follows the last ';'.
      const parts = buf.split(';');
      stack.push({ selector: parts.pop().trim(), pending: parts.join(';') });
      buf = '';
    } else if (ch === '}' && depth === 0) {
      const frame = stack.pop();
      const body = `${frame?.pending ?? ''};${buf}`;
      const decls = splitTop(body, ';')
        .map((d) => {
          const at = d.indexOf(':');
          return at > 0 ? { prop: d.slice(0, at).trim().toLowerCase(), value: d.slice(at + 1).trim() } : null;
        })
        .filter(Boolean);
      if (decls.length) out.push({ selector: frame?.selector ?? '', context: stack.map((s) => s.selector), decls });
      buf = '';
    } else buf += ch;
  }
  return out;
}

export const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/i;

export function rel(file) {
  return relative(repoRoot, join(repoRoot, file));
}
