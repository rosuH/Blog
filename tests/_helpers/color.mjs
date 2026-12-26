// WCAG contrast for the colour syntaxes global.css uses: hex, rgb() and oklch(), with alpha.
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const clamp = (v) => Math.min(1, Math.max(0, v));

// -> [r, g, b, alpha], each 0..1 in sRGB
export function parseColor(text) {
  const css = text.trim();
  let m = css.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (m) {
    const channel = (hex) => parseInt(hex, 16) / 255;
    return [...m[1].match(/../g).map(channel), m[2] ? channel(m[2]) : 1];
  }
  m = css.match(/^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/);
  if (m) return [m[1] / 255, m[2] / 255, m[3] / 255, Number(m[4] ?? 1)];
  m = css.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
  if (m) {
    const L = m[1] / 100;
    const a = m[2] * Math.cos((m[3] * Math.PI) / 180);
    const b = m[2] * Math.sin((m[3] * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const n = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * n + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * n - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * n + 1.707614701 * s,
    ]
      .map((v) => toGamma(clamp(v)))
      .concat(Number(m[4] ?? 1));
  }
  throw new Error(`cannot read colour "${text}"`);
}

// Paints a (possibly translucent) colour over an opaque one.
export const over = (top, base) => [...[0, 1, 2].map((i) => top[i] * top[3] + base[i] * (1 - top[3])), 1];

const luminance = ([r, g, b]) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

export function contrast(text, background) {
  const [hi, lo] = [luminance(over(text, background)), luminance(background)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}
