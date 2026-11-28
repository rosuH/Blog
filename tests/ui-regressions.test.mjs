import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const repoRoot = new URL('..', import.meta.url).pathname;
const distDir = join(repoRoot, 'dist');

function buildSite() {
  rmSync(distDir, { recursive: true, force: true });
  execFileSync('npm', ['run', 'build'], {
    cwd: repoRoot,
    stdio: 'pipe',
    encoding: 'utf8',
  });
}

function readDist(...segments) {
  return readFileSync(join(distDir, ...segments), 'utf8');
}

function readSource(...segments) {
  return readFileSync(join(repoRoot, ...segments), 'utf8');
}

// Every .astro and .css file under a source directory, joined (for repo-wide bans).
function readSourceTree(...segments) {
  const root = join(repoRoot, ...segments);
  return readdirSync(root, { recursive: true })
    .filter((file) => /\.(astro|css)$/.test(file))
    .map((file) => readFileSync(join(root, file), 'utf8'))
    .join('\n');
}

function readAstroJs() {
  const astroDir = join(distDir, '_astro');
  if (!existsSync(astroDir)) return '';
  return readdirSync(astroDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(join(astroDir, f), 'utf8'))
    .join('\n');
}

function countMatches(text, pattern) {
  const matches = text.match(pattern);
  return matches ? matches.length : 0;
}

function cssBlock(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `Missing CSS block for ${selector}`);
  return match[1];
}

// Runs DitherScene's client script against a fake DOM, fetch, timers and a 60 Hz rAF clock.
// The 2D contexts are blank (glyphs and frame pixels read back transparent), which is enough to
// drive loading and playback; the scene canvas records every repaint (clearRect) with its time.
async function startDitherScene({ article = false, wide = true, reduce = false } = {}) {
  const { stripTypeScriptTypes } = await import('node:module');
  const script = readSource('src', 'components', 'DitherScene.astro').match(/<script>([\s\S]*?)<\/script>/)[1];
  const js = stripTypeScriptTypes(script);
  const fetched = [];
  const bitmaps = [];
  const paints = [];
  const listeners = new Map();
  let callbacks = new Map();
  let timers = [];
  let rafId = 0;
  let now = 0;
  const canvas = (onClear) => {
    const el = { width: 0, height: 0 };
    const ctx = {
      canvas: el,
      setTransform() {},
      clearRect: () => onClear?.(),
      fillText() {},
      drawImage() {},
      measureText: () => ({ width: 3.6 }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    };
    el.getContext = () => ctx;
    return el;
  };
  const elements = {
    'dither-scene': {
      dataset: { pageKind: article ? 'article' : 'home', fps: '12' },
      clientWidth: 1440,
      clientHeight: 900,
      querySelector: () => null,
      style: { setProperty() {} },
    },
    'dither-ascii': canvas(() => paints.push(now)),
  };
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  const doc = {
    hidden: false,
    documentElement: { classList: { contains: () => false } },
    fonts: { load: async () => [] },
    getElementById: (id) => elements[id] ?? null,
    querySelector: () => null,
    createElement: () => canvas(),
    addEventListener: (type, fn) => listeners.set(type, fn),
  };
  const env = {
    document: doc,
    window: {
      devicePixelRatio: 2,
      innerHeight: 900,
      matchMedia: (query) => ({
        matches: query.includes('min-width: 768px') ? wide : query.includes('reduce') && reduce,
        addEventListener() {},
      }),
      addEventListener() {},
    },
    getComputedStyle: () => ({ fontFamily: 'monospace', fontSize: '16px', getPropertyValue: () => '' }),
    MutationObserver: class {
      observe() {}
    },
    setTimeout: (fn, ms = 0) => timers.push({ at: now + ms, fn }),
    clearTimeout() {},
    fetch: async (url) => {
      fetched.push(url);
      await flush();
      return { ok: true, blob: async () => url };
    },
    createImageBitmap: async (url) => {
      const bitmap = { url, closed: false, close() { this.closed = true; } };
      bitmaps.push(bitmap);
      return bitmap;
    },
    requestAnimationFrame: (cb) => {
      callbacks.set(++rafId, cb);
      return rafId;
    },
    cancelAnimationFrame: (id) => callbacks.delete(id),
  };
  new Function(...Object.keys(env), js)(...Object.values(env));
  const advance = async (ms) => {
    for (const end = now + ms; now < end; ) {
      await flush();
      await flush();
      now += 1000 / 60;
      const due = timers.filter((t) => t.at <= now);
      timers = timers.filter((t) => t.at > now);
      due.forEach((t) => t.fn());
      await flush();
      const frame = callbacks;
      callbacks = new Map();
      for (const cb of frame.values()) cb(now);
    }
  };
  return {
    fetched,
    bitmaps,
    paints,
    advance,
    pendingFrames: () => callbacks.size,
    setHidden: (hidden) => {
      doc.hidden = hidden;
      listeners.get('visibilitychange')?.();
    },
  };
}

test('homepage foregrounds recent writing in Chinese with archive grouping hooks', () => {
  const html = readDist('index.html');
  const homeSource = readSource('src', 'pages', 'index.astro');
  const bioSource = readSource('src', 'components', 'Bio.astro');

  assert.match(html, /最近写作/);
  assert.match(html, /全部归档/);
  assert.match(html, /写 Android、技术，也写生活。/);
  assert.doesNotMatch(html, /按时间顺序整理的技术与生活笔记。/);
  assert.doesNotMatch(html, /其余文章按年份整理，方便快速浏览。/);
  // Header: a plain 归档 text link beside the theme toggle
  assert.match(html, /<nav class="site-nav" aria-label="站点"[^>]*>\s*<a href="\/archive\/" class="site-nav__link"[^>]*>归档<\/a>/);
  // Bio: above-the-fold avatar + the one-line site description + visible text links (no icon-only links)
  assert.match(html, /class="bio-avatar"[^>]*loading="eager"[^>]*fetchpriority="high"/);
  assert.match(html, /<p class="bio-desc"[^>]*>写 Android、技术，也写生活。<\/p>/);
  assert.match(html, /<nav class="bio-links" aria-label="作者链接"/);
  assert.match(html, /class="bio-link"[^>]*>主页<\/a>/);
  assert.match(html, /class="bio-link"[^>]*>GitHub<\/a>/);
  assert.match(html, /class="bio-link"[^>]*>X<\/a>/);
  assert.doesNotMatch(html, /aria-label="GitHub"|aria-label="X"/);
  assert.doesNotMatch(bioSource, /<svg/);
  assert.match(html, /data-reveal="intro"/);
  assert.match(html, /data-stagger="featured-posts"/);
  assert.match(html, /--item-index: 0/);
  // One visible date format site-wide: YYYY/MM/DD
  assert.match(html, /<time class="post-date"[^>]*>\s*\d{4}\/\d{2}\/\d{2}\s*<\/time>/);
  // Rows stay near the reading measure so a title and its date read as one line
  assert.match(homeSource, /\.home-section\s*\{\s*max-width:\s*38rem/);
  // ArchiveYearPill renders .archive-year, so the homepage rule must reach past Astro scoping
  assert.match(homeSource, /\.archive-entry :global\(\.archive-year\)/);
  assert.doesNotMatch(homeSource, /\.post-row--featured\s*\{[^}]*background:/s);
  assert.doesNotMatch(homeSource, /\.tagline\s*\{[^}]*background:/s);
  assert.doesNotMatch(homeSource, /\.tagline\s*\{[^}]*border-left:/s);
  assert.doesNotMatch(homeSource, /\.tagline::before/);
});

test('homepage links to archive without rendering the full historical index', () => {
  const html = readDist('index.html');
  const homeSource = readSource('src', 'pages', 'index.astro');

  assert.match(html, /href="\/archive\/"/);
  assert.match(html, /查看全部归档/);
  assert.doesNotMatch(html, /id="archive-year-2018"/);
  assert.doesNotMatch(html, /id="archive-year-2016"/);
  assert.doesNotMatch(homeSource, /archiveGroups\.map/);
  assert.match(homeSource, /getArchiveSummary/);
});

test('archive page renders the complete historical index by year', () => {
  const html = readDist('archive', 'index.html');
  const archiveSource = readSource('src', 'pages', 'archive.astro');
  const postsHelper = readSource('src', 'utils', 'posts.ts');

  assert.match(html, /完整归档/);
  assert.match(html, /id="archive-year-2021"/);
  assert.match(html, /id="archive-year-2016"/);
  assert.match(html, /SparseArray 简介/);
  assert.match(html, /启用 HTTPS 札记/);
  assert.match(html, /<time[^>]+datetime="2021-07-23T/);
  // Rows keep MM/DD: the year is the pinned group heading
  assert.match(html, /<time class="post-date"[^>]*>\s*\d{2}\/\d{2}\s*<\/time>/);
  // No English eyebrow over the title; the header nav marks where the reader is
  assert.doesNotMatch(html, /archive-page__eyebrow/);
  assert.match(html, /class="site-nav__link" aria-current="page"[^>]*>归档<\/a>/);
  assert.match(archiveSource, /getArchiveGroups/);
  assert.match(postsHelper, /export function getSortedPosts/);
  assert.match(postsHelper, /export function getLatestPosts/);
  assert.match(postsHelper, /export function getArchiveGroups/);
  assert.match(postsHelper, /export function getArchiveSummary/);
  assert.match(postsHelper, /export function getSeriesAdjacent/);
});

test('article page renders a single h1 and Chinese post navigation labels', () => {
  const html = readDist('Manifesto-for-Minimalist-Software-Engineers-CN', 'index.html');
  const js = readAstroJs();

  assert.equal(countMatches(html, /<h1\b/g), 1);
  assert.doesNotMatch(html, /Earlier|Later/);
  assert.match(html, /上一篇|下一篇/);
  assert.match(html + js, /已复制/);
});

test('every built page renders exactly one h1; posts written with # chapters are demoted below the title', () => {
  const pages = ['index.html', '404.html', ...readdirSync(distDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(distDir, entry.name, 'index.html')))
    .map((entry) => join(entry.name, 'index.html'))];

  assert.ok(pages.length > 30, `expected every article route, found ${pages.length} pages`);
  for (const page of pages) {
    assert.equal(countMatches(readDist(page), /<h1\b/g), 1, `${page} should render exactly one h1`);
  }
  // This post writes its chapters with #; they become h2s under the title
  assert.match(readDist('web-view-ad-blocker', 'index.html'), /<h2\b[^>]*>前言<\/h2>/);
});

test('404 page provides a strong recovery path back into content', () => {
  const html = readDist('404.html');
  const notFoundSource = readSource('src', 'pages', '404.astro');

  // Two quiet text links; no solid button, no duplicate 查看最新文章, no kicker
  assert.match(html, /<a href="\/" class="not-found-link"[^>]*>返回首页<\/a>/);
  assert.match(html, /<a href="\/archive\/" class="not-found-link"[^>]*>全部归档<\/a>/);
  assert.doesNotMatch(html, /查看最新文章|not-found-primary|not-found-kicker/);
  assert.match(html, /最近文章/);
  assert.match(html, /<time[^>]+class="recovery-date"[^>]*>\s*\d{4}\/\d{2}\/\d{2}\s*<\/time>/);
  // Serif numerals; recovery rows are visible even where the entrance animation does not run
  assert.match(notFoundSource, /\.not-found h1\s*\{[^}]*font-family:\s*var\(--font-display\)/);
  assert.doesNotMatch(notFoundSource, /\.recovery-post\s*\{[^}]*opacity:\s*0/);
});

test('build emits the expected article route', () => {
  assert.equal(existsSync(join(distDir, 'Manifesto-for-Minimalist-Software-Engineers-CN', 'index.html')), true);
});

test('theme toggle cycles 浅色 → 深色 → 跟随系统 and names the current mode', () => {
  const html = readDist('index.html');
  const darkModeSource = readSource('src', 'components', 'DarkMode.astro');
  const layoutSource = readSource('src', 'layouts', 'Layout.astro');

  // Server default is 跟随系统; the label says the current mode and what a click switches to
  assert.match(html, /id="theme-toggle"[^>]*data-theme-mode="system"/);
  assert.match(html, /id="theme-toggle"[^>]*aria-label="主题：跟随系统，点按切换到浅色"/);
  assert.match(html, /class="system-icon"/);
  assert.match(darkModeSource, /light: 'dark', dark: 'system', system: 'light'/);
  assert.match(darkModeSource, /localStorage\.removeItem\('theme'\)/);
  // 跟随系统 follows OS changes live
  assert.match(darkModeSource, /matchMedia\('\(prefers-color-scheme: dark\)'\)/);
  assert.match(darkModeSource, /addEventListener\('change'/);
  // A three-state cycle is not a toggle button
  assert.doesNotMatch(html, /aria-pressed/);
  assert.doesNotMatch(darkModeSource, /aria-pressed/);
  // A stored choice picks the glyph before first paint, so nothing swaps on load
  assert.match(layoutSource, /root\.dataset\.themeMode = theme/);
});

test('theme and page background are initialized before stylesheet discovery', () => {
  const html = readDist('index.html');
  const layoutSource = readSource('src', 'layouts', 'Layout.astro');
  const darkModeSource = readSource('src', 'components', 'DarkMode.astro');
  const firstStylesheet = html.indexOf('rel="stylesheet"');
  const themeInit = html.indexOf('data-critical-theme-init');
  const backgroundInit = html.indexOf('data-critical-page-background');
  const headBeforeStyles = html.slice(0, firstStylesheet);

  assert.notEqual(firstStylesheet, -1);
  assert.notEqual(themeInit, -1);
  assert.notEqual(backgroundInit, -1);
  assert.ok(themeInit < firstStylesheet, 'theme init must run before stylesheet discovery');
  assert.ok(backgroundInit < firstStylesheet, 'critical background must be inline before stylesheet discovery');
  assert.match(headBeforeStyles, /html\.dark/);
  assert.match(headBeforeStyles, /background-color:\s*oklch\(98% 0\.006 85\)/);
  assert.match(headBeforeStyles, /background-color:\s*oklch\(18\.5% 0\.012 252\)/);
  // Cloudflare Rocket Loader rewrites scripts unless data-cfasync="false".
  assert.match(headBeforeStyles, /data-critical-theme-init[^>]*data-cfasync="false"|data-cfasync="false"[^>]*data-critical-theme-init/);
  assert.match(headBeforeStyles, /prefers-color-scheme:\s*dark/);
  assert.match(headBeforeStyles, /style\.backgroundColor/);
  // After load CSS owns the background (incl. morning/dusk paper): the colour literals live only in Layout
  assert.match(layoutSource, /window\.addEventListener\('load', \(\) => \{ root\.style\.backgroundColor = ''; \}/);
  assert.match(darkModeSource, /root\.style\.backgroundColor = ''/);
  assert.doesNotMatch(darkModeSource, /oklch\(/);
});

test('dither scene sets two still dither frames as a moving stippled ASCII scene on one canvas', () => {
  const source = readSource('src', 'components', 'DitherScene.astro');
  const layoutSource = readSource('src', 'layouts', 'Layout.astro');
  const homeHtml = readDist('index.html');
  const articleHtml = readDist('2026-04-25-year-end-summary', 'index.html');

  assert.match(layoutSource, /DitherScene/);
  assert.doesNotMatch(layoutSource, /BambooShadow/);
  // Two still 1-bit frames are the only source; the motion is made in code, so no frame sequence
  assert.match(source, /load\('\/dither\/cloud\.webp'\)/);
  assert.match(source, /load\('\/dither\/tree\.webp'\)/);
  assert.doesNotMatch(source, /\/frame-/);
  assert.match(source, /createImageBitmap/);
  assert.match(homeHtml, /<canvas id="dither-ascii"/);
  assert.match(articleHtml, /<canvas id="dither-ascii"/);
  // Many clouds cut from the cloud frame drift across at their own speeds; the palm sways and the
  // swash runs up the beach in a baked loop
  assert.match(source, /const PIECES = \[/);
  assert.match(source, /cl\.x0 \+ cl\.v \* t/);
  assert.match(source, /swashAmp\[y\] \* swashX\[x\]/);
  assert.match(source, /dx = lean \* bend\[y\]/);
  // Stippling: dot-like marks only (no strokes, slashes or brackets), broken up by a 4×4 Bayer order
  const chars = source.match(/const CHARS = \[([^\]]*)\]/)[1];
  assert.doesNotMatch(chars, /[/\\|()<>#=+~_^-]/);
  assert.match(source, /const BAYER = \[0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5\]/);
  // The CSS moon disc and halo are gone: the moon is set in the same marks, never on articles
  assert.doesNotMatch(source, /dither-moon/);
  assert.match(source, /if \(!article && W >= 1280\)/);
  // Phones get no fixed scene: hidden below 768px, and the script fetches nothing there
  assert.match(source, /@media not all and \(min-width: 768px\)\s*\{\s*#dither-scene\s*\{\s*display:\s*none/);
  assert.match(source, /matchMedia\('\(min-width: 768px\)'\)/);
  // ...instead the home page ends on a still shoreline under the footer, shown only below 768px:
  // the lazy dither frame is the source (and the no-JS fallback), the canvas carries the ASCII
  assert.match(homeHtml, /<div class="shoreline"[^>]*aria-hidden="true"[^>]*>\s*<img src="\/dither\/tree\.webp" alt=""[^>]*loading="lazy"[^>]*>\s*<canvas id="shoreline-ascii"/);
  assert.ok(homeHtml.indexOf('class="shoreline"') > homeHtml.indexOf('class="site-footer"'), 'shoreline must come after the footer');
  assert.doesNotMatch(articleHtml, /class="shoreline"/);
  assert.match(layoutSource, /\.shoreline\s*\{\s*display:\s*none;\s*\}/);
  assert.match(layoutSource, /@media not all and \(min-width: 768px\)\s*\{\s*\.shoreline\s*\{\s*display:\s*block/);
  assert.match(layoutSource, /\.shoreline\.is-ascii img\s*\{\s*display:\s*none/);
  // No img.src frame swapping (causes decode flicker)
  assert.doesNotMatch(source, /\.src\s*=/);
});

test('dither scene lives in the page margins at full strength', () => {
  const source = readSource('src', 'components', 'DitherScene.astro');

  // A horizontal mask keeps every scene pixel (dots, moon, light) out of the reading band
  assert.match(source, /-webkit-mask-image:\s*var\(--scene-mask\)/);
  assert.match(source, /\n\s*mask-image:\s*var\(--scene-mask\)/);
  assert.match(source, /--scene-safe:\s*var\(--media-width\)/);
  assert.match(source, /#dither-scene\[data-page-kind='article'\]\s*\{[^}]*--scene-safe:\s*var\(--content-width\)/);
  assert.match(source, /@media \(min-width: 1180px\)\s*\{\s*#dither-scene\[data-page-kind='article'\]\s*\{\s*--scene-pad-right:\s*15\.5rem/);
  // The band follows each page's real text: home stops 38rem past the text start, archive hugs the 700px column
  assert.match(readDist('index.html'), /id="dither-scene"[^>]*data-page-kind="home"/);
  assert.match(readDist('archive', 'index.html'), /id="dither-scene"[^>]*data-page-kind="archive"/);
  assert.match(readDist('404.html'), /id="dither-scene"[^>]*data-page-kind="page"/);
  assert.match(source, /#dither-scene\[data-page-kind='home'\]\s*\{[^}]*--scene-end:[^}]*38rem/);
  assert.match(source, /#dither-scene\[data-page-kind='archive'\]\s*\{[^}]*--scene-start:[^}]*var\(--content-width\)[^}]*--scene-end:[^}]*var\(--content-width\)/);
  // Light prints like the old 0.9 multiply; at night the same marks are a dim moonlit grey. No blur.
  assert.match(source, /alpha: dark \? \[0, 0\.2, 0\.32, 0\.46\] : \[0, 0\.46, 0\.68, 0\.86\]/);
  assert.doesNotMatch(source, /blur\(/);
  // The moon sits in the right gutter beyond the 980px column, below the header line, sized to
  // what is left of the gutter after the band's feather, so the mask never cuts it
  assert.match(source, /const size = clamp\(W \/ 2 - media \/ 2 - 2\.5 \* rem - right - rem, 0, 8\.5 \* rem\)/);
  assert.match(source, /const top = clamp\(H \* 0\.11, 5\.5 \* rem, 8 \* rem\)/);
  // Nothing is set above the header line
  assert.match(source, /top: 4\.75 \* rem/);
  // Below the footer's last line the band opens, so the beach runs the full width at the end of
  // the page: a second mask layer tracks that line, and pages with a ground leave room for it
  assert.match(source, /--ground-mask: linear-gradient\(to bottom, transparent var\(--ground-top\)/);
  assert.match(source, /mask-image: var\(--scene-mask\), var\(--ground-mask\)/);
  assert.match(source, /setProperty\('--ground-top'/);
  const layoutSource = readSource('src', 'layouts', 'Layout.astro');
  assert.match(layoutSource, /@media \(min-width: 768px\)\s*\{\s*\.site-footer--ground\s*\{\s*padding-bottom: calc\(2rem \+ min\(17\.6vh, 10\.625rem\)\)/);
  assert.match(readDist('index.html'), /<footer class="site-footer site-footer--ground"/);
  assert.match(readDist('2026-04-25-year-end-summary', 'index.html'), /<footer class="site-footer"/);
});

test('dither scene keeps flowing while visible, pauses with the tab, and holds still under reduced motion', async () => {
  const home = await startDitherScene();
  await home.advance(10000);

  // Each still frame is fetched exactly once, and nothing else
  assert.deepEqual([...home.fetched].sort(), ['/dither/cloud.webp', '/dither/tree.webp']);
  // A decoded bitmap lives only while its pixels are read
  assert.equal(home.bitmaps.length, 2);
  assert.ok(home.bitmaps.every((bitmap) => bitmap.closed));
  // Still flowing after 10 s: 12 repaints a second, and the loop is still scheduled
  const lastFive = home.paints.filter((at) => at > 5000).length;
  assert.ok(lastFive >= 55 && lastFive <= 62, `expected ~60 repaints in 5 s, got ${lastFive}`);
  assert.ok(home.pendingFrames() > 0);

  // A hidden tab stops the loop outright; showing it again resumes
  home.setHidden(true);
  const before = home.paints.length;
  await home.advance(2000);
  assert.equal(home.paints.length, before);
  assert.equal(home.pendingFrames(), 0);
  home.setHidden(false);
  await home.advance(1000);
  assert.ok(home.paints.length - before >= 10);

  // Articles are sky-only (the clouds still drift); phones fetch nothing and draw nothing
  const article = await startDitherScene({ article: true });
  await article.advance(3000);
  assert.deepEqual(article.fetched, ['/dither/cloud.webp']);
  assert.ok(article.paints.filter((at) => at > 2000).length >= 10);
  const phone = await startDitherScene({ wide: false });
  await phone.advance(1000);
  assert.deepEqual(phone.fetched, []);
  assert.deepEqual(phone.paints, []);

  // Reduced motion: the two stills only, painted as soon as they are set, then nothing moves
  const still = await startDitherScene({ reduce: true });
  await still.advance(3000);
  assert.deepEqual([...still.fetched].sort(), ['/dither/cloud.webp', '/dither/tree.webp']);
  assert.ok(still.paints.length > 0 && still.paints.every((at) => at < 500));
  assert.equal(still.pendingFrames(), 0);
});

test('color system is a near-monochrome sunlit wall with a single sun amber', () => {
  const css = readSource('src', 'styles', 'global.css');
  const homeSource = readSource('src', 'pages', 'index.astro');
  const layoutSource = readSource('src', 'layouts', 'Layout.astro');
  const articleSource = readSource('src', 'pages', '[slug].astro');

  // 近单色：暖白纸 + 墨色 + 唯一的阳光琥珀
  assert.match(css, /--sun:\s+oklch\(44% 0\.11 70\)/);
  assert.match(css, /--paper:\s+oklch\(98% 0\.006 85\)/);
  assert.match(css, /--accent:\s+var\(--sun\)/);
  assert.match(css, /--bg:\s+var\(--paper\)/);
  // 比 --fg-muted（49%）浅一档，且对三种纸色都 ≥ 4.5:1；54% 是同时满足两点的最浅值
  // （57% 在纸面上只有 4.21:1，黄昏纸 4.11:1）
  assert.match(css, /--fg-subtle:\s+oklch\(54% 0\.012 250\)/);
  // 唯一的装饰物理：升起 + 投向左下的影子
  assert.match(css, /--lift-shadow:/);
  assert.match(css, /--lift-shadow-text:/);
  assert.match(css, /\.post-link:hover \.post-title,\s*\.post-link:focus-visible \.post-title\s*\{[\s\S]*?translateY\(-2px\)/);
  assert.match(css, /\.post-link:hover \.post-title,\s*\.post-link:focus-visible \.post-title\s*\{[\s\S]*?text-shadow:\s*var\(--lift-shadow-text\)/);
  // 禁止任何"画上去"的痕迹：涂鸦遮罩、列表分隔线、年份胶囊（页边 dither 的遮罩只写在 DitherScene 里）
  assert.doesNotMatch(css, /scribble/);
  assert.doesNotMatch(css, /mask-image/);
  assert.doesNotMatch(css, /\.post-row\s*\{[^}]*border/);
  assert.doesNotMatch(css, /\.archive-year::before/);
  assert.doesNotMatch(css, /\.archive-year::after/);
  assert.doesNotMatch(homeSource, /mask-image/);
  // 正文链接不只靠颜色：1px 下划线、偏移 0.25em、琥珀 45%；hover / 聚焦时升到满色
  assert.match(css, /\.prose a\s*\{[^}]*text-decoration:\s*underline;\s*text-decoration-thickness:\s*1px;\s*text-underline-offset:\s*0\.25em;\s*text-decoration-color:\s*color-mix\(in oklab, var\(--sun\) 45%, transparent\)/);
  assert.match(css, /\.prose a:not\(:has\(> img\)\):hover,\s*\.prose a:not\(:has\(> img\)\):focus-visible\s*\{[^}]*text-decoration-color:\s*var\(--sun\)/);
  // 列表标题是衬线大字，条目间只有留白
  assert.match(css, /\.post-title\s*\{[\s\S]*?font-family:\s*var\(--font-serif\)/);
  assert.match(css, /\.post-row \+ \.post-row\s*\{[^}]*margin-top/);
  // 年份是纯排版数字；琥珀只给能点的年份，不可点的年份和文章标签用中性墨色
  assert.match(css, /a\.archive-year\s*\{\s*color:\s*var\(--sun\)/);
  assert.match(css, /span\.archive-year\s*\{\s*color:\s*var\(--fg-muted\)/);
  assert.match(css, /\.archive-year\s*\{[\s\S]*?font-family:\s*var\(--font-serif\)/);
  assert.match(articleSource, /\.article-tag\s*\{[^}]*color:\s*var\(--fg-muted\)/);
  // 这面墙有时间：光色随本地时刻微调
  assert.match(layoutSource, /dataset\.daytime = 'morning'/);
  assert.match(layoutSource, /dataset\.daytime = 'dusk'/);
  assert.match(css, /html:not\(\.dark\)\[data-daytime='dusk'\]/);
  assert.match(homeSource, /home-section--recent/);
});

test('quiet archive visual system uses shared list and year hooks', () => {
  const css = readSource('src', 'styles', 'global.css');
  const homeSource = readSource('src', 'pages', 'index.astro');
  const archiveSource = readSource('src', 'pages', 'archive.astro');
  const postListSource = readSource('src', 'components', 'PostList.astro');
  const yearPillSource = readSource('src', 'components', 'ArchiveYearPill.astro');

  // 旧的别名 token 已删除，全站不得再引用
  assert.doesNotMatch(readSourceTree('src'), /--(?:avatar-(?:blue|peach)|support|divider-(?:soft|warm)|accent-soft)\b/);
  assert.match(css, /--control-paper:/);
  // 列表没有分隔线，条目间只有留白
  assert.doesNotMatch(css, /\.post-row\s*\{[^}]*border-top/);
  assert.match(css, /\.post-row \+ \.post-row\s*\{[^}]*margin-top/);
  // 年份是纯排版数字，不再是手绘胶囊
  assert.doesNotMatch(css, /\.archive-year::before/);
  assert.doesNotMatch(css, /\.archive-year::after/);
  // 归档页年份钉在左列做路标
  assert.match(archiveSource, /\.archive-year-heading\s*\{[\s\S]*?position:\s*sticky/);
  assert.match(postListSource, /post-list--featured/);
  assert.match(postListSource, /post-list--archive/);
  assert.match(yearPillSource, /class="archive-year"/);
  assert.match(homeSource, /archive-entry/);
  assert.match(archiveSource, /archive-groups--full/);
});

test('closed overlays are inert and floating controls meet touch target size', () => {
  const articleSource = readSource('src', 'pages', '[slug].astro');
  const css = readSource('src', 'styles', 'global.css');
  const bioSource = readSource('src', 'components', 'Bio.astro');

  assert.match(articleSource, /id="img-lightbox"[^>]+aria-hidden="true"[^>]+inert/);
  assert.match(articleSource, /lightbox\.removeAttribute\('inert'\)/);
  assert.match(articleSource, /lightbox\.setAttribute\('inert', ''\)/);
  assert.match(articleSource, /is-pointer-open/);
  assert.match(articleSource, /event\.detail > 0/);
  assert.match(articleSource, /\.img-lightbox\.is-pointer-open \.img-lightbox__img:focus-visible/);
  assert.match(articleSource, /tocMobile\.setAttribute\('inert', ''\)/);
  assert.match(articleSource, /tocMobile\.removeAttribute\('inert'\)/);
  assert.match(articleSource, /tocTrigger\.setAttribute\('aria-controls', 'mobile-toc'\)/);
  // Standalone images open through a real button, so the keyboard reaches the lightbox
  assert.match(articleSource, /'\.media-figure:not\(\.livephoto\) \.media-zoom'/);
  // The closed lightbox <img> has no src at all (not even src=""): set on open, removed on close
  assert.match(articleSource, /<img class="img-lightbox__img" alt="" tabindex="0" \/>/);
  assert.match(articleSource, /lbImg\.removeAttribute\('src'\)/);
  // TOC: right after the header in tab order; a jump updates the hash and moves focus to the heading
  assert.match(articleSource, /prose\.parentNode\?\.insertBefore\(tocAside, prose\)/);
  assert.match(articleSource, /history\.replaceState\(null, '', `#\$\{id\}`\)/);
  assert.match(articleSource, /heading\.focus\(\{ preventScroll: true \}\)/);

  const quietControl = cssBlock(css, '.quiet-control');
  const tocTrigger = cssBlock(css, '.toc-trigger');
  const tocMobileClose = cssBlock(css, '.toc-mobile__close');
  const backToTop = cssBlock(css, '.back-to-top');
  const copyBtn = cssBlock(css, '.copy-btn');
  const bioLink = cssBlock(bioSource, '.bio-link');

  assert.match(quietControl, /background:\s*var\(--control-paper\)/);
  assert.match(tocTrigger, /min-height:\s*2\.75rem/);
  assert.match(tocTrigger, /background:\s*var\(--control-paper\)/);
  assert.match(tocMobileClose, /width:\s*2\.75rem;[\s\S]*height:\s*2\.75rem/);
  assert.match(backToTop, /width:\s*2\.75rem;[\s\S]*height:\s*2\.75rem/);
  assert.match(backToTop, /background:\s*var\(--control-paper\)/);
  assert.match(copyBtn, /background:\s*var\(--control-paper\)/);
  assert.match(bioLink, /min-height:\s*2\.75rem;[\s\S]*min-width:\s*2\.75rem/);
  assert.doesNotMatch(tocTrigger, /backdrop-filter:\s*blur/);
  assert.doesNotMatch(backToTop, /backdrop-filter:\s*blur/);
  assert.doesNotMatch(tocTrigger, /color:\s*var\(--bg\)/);
  assert.doesNotMatch(backToTop, /color:\s*var\(--bg\)/);
  // Invisible controls cannot take focus; the drawer's close button sits in thumb reach, bottom-right
  assert.match(backToTop, /visibility:\s*hidden/);
  assert.match(cssBlock(css, '.back-to-top.is-visible'), /visibility:\s*visible/);
  assert.match(tocMobileClose, /bottom:\s*max\(0\.85rem, env\(safe-area-inset-bottom\)\)/);
  assert.doesNotMatch(tocMobileClose, /\btop:/);
});

test('motion system stays quiet and ink-like', () => {
  const css = readSource('src', 'styles', 'global.css');
  const homeSource = readSource('src', 'pages', 'index.astro');
  const articleSource = readSource('src', 'pages', '[slug].astro');
  const darkModeSource = readSource('src', 'components', 'DarkMode.astro');

  assert.match(css, /--ease-quiet:\s+cubic-bezier/);
  assert.match(homeSource, /@keyframes home-settle/);
  assert.doesNotMatch(homeSource, /ink-line-reveal/);
  assert.doesNotMatch(homeSource, /quote-stroke-reveal/);
  assert.match(css, /transform var\(--duration-fast\) var\(--ease-quiet\)/);
  assert.doesNotMatch(articleSource, /prose\.style\.opacity/);
  assert.match(articleSource, /behavior:\s+prefersReducedMotion \? 'auto' : 'smooth'/);
  assert.match(darkModeSource, /transform:\s+scale\(1\.06\)/);
  // Entrances animate from their keyframes only: the resting state is visible where animation does not run
  assert.doesNotMatch(css, /\.post-row--featured\s*\{[^}]*opacity:\s*0/);
});

test('article page exposes editorial layout hooks and overflow-safe media styles', () => {
  const html = readDist('2026-04-25-year-end-summary', 'index.html');
  const articleSource = readSource('src', 'pages', '[slug].astro');
  const css = readSource('src', 'styles', 'global.css');

  assert.match(html, /class="article-shell"/);
  assert.match(html, /class="article-header"/);
  assert.match(html, /class="article-title"/);
  assert.match(html, /class="article-date"/);
  assert.doesNotMatch(html, /__ASTRO_IMAGE_/);
  assert.match(html, /<img[^>]+alt="澳门大三巴牌坊"/);
  assert.match(css, /--content-width:\s+700px/);
  assert.match(css, /--media-width:\s+980px/);
  assert.match(css, /\.media-figure\s*\{/);
  assert.match(css, /position:\s*absolute/);
  assert.match(css, /overflow-wrap:\s+anywhere/);
  assert.match(css, /overflow-x:\s+auto/);
  assert.match(articleSource, /article-shell/);
  // No kicker above the title; Chinese titles break between words, not inside them
  assert.doesNotMatch(html, /article-kicker/);
  assert.match(articleSource, /\.article-title\s*\{[^}]*font-size:\s*2\.6rem;[^}]*word-break:\s*keep-all/);
  // One visible date format site-wide: YYYY/MM/DD, set in mono
  assert.match(html, /<time class="article-date"[^>]*>\s*\d{4}\/\d{2}\/\d{2}\s*<\/time>/);
  assert.match(articleSource, /\.article-date\s*\{[^}]*font-family:\s*var\(--font-mono\)/);
  // A caption-like alt prints below the image (aria-hidden: the alt and the zoom label already say it)
  assert.match(html, /<figure class="media-figure"><button type="button" class="media-zoom" aria-label="查看大图：澳门大三巴牌坊"><picture>[\s\S]*?<\/picture><\/button><figcaption aria-hidden="true">澳门大三巴牌坊<\/figcaption><\/figure>/);
  // Live Photo: no zoom button (the LIVE badge is its control); the caption is the figure's last child
  const livePhoto = html.match(/<figure class="livephoto[^"]*"[^>]*>[\s\S]*?<\/figure>/)?.[0] ?? '';
  assert.match(livePhoto, /<\/div><figcaption aria-hidden="true">玻璃茶壶和一杯泡好的绿茶<\/figcaption><\/figure>$/);
  assert.doesNotMatch(livePhoto, /media-zoom/);
  // Captions sit below the media in muted ink: no overlay, no blur, no ellipsis
  const caption = cssBlock(css, '.media-figure figcaption');
  assert.match(caption, /color:\s*var\(--fg-muted\)/);
  assert.doesNotMatch(caption, /position:\s*absolute|backdrop-filter|text-overflow/);
});

test('article ends with a mark, the series link, post nav, the author line and archive/RSS links', () => {
  const html = readDist('lets-using-https', 'index.html');
  const seriesNav = (slug) => readDist(slug, 'index.html').match(/<nav class="series-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
  const tail = ['class="article-end"', 'class="series-nav"', 'class="post-nav"', 'class="article-footer"', 'class="article-more"']
    .map((hook) => html.indexOf(hook));

  assert.ok(tail.every((at, i) => at > -1 && (i === 0 || at > tail[i - 1])), `article tail out of order: ${tail}`);
  assert.match(html, /<div class="article-end" aria-hidden="true"[^>]*>· · ·<\/div>/);
  // Series come from titles: the next part when there is one, otherwise the previous one
  assert.match(seriesNav('lets-using-https'), /href="\/lets-using-https-2\/"[\s\S]*同系列下一篇[\s\S]*启用 HTTPS 札记（续）/);
  assert.match(seriesNav('lets-using-https-2'), /href="\/lets-using-https\/"[\s\S]*同系列上一篇[\s\S]*启用 HTTPS 札记</);
  assert.match(seriesNav('using-viewpager-to-make-a-banner-1'), /href="\/using-viewpager-to-make-a-banner-2\/"[\s\S]*同系列下一篇/);
  assert.match(seriesNav('custom-viewgroup-1-cons-and-pros'), /href="\/custom-viewgroup-2-initialization-measure-and-layout\/"[\s\S]*同系列下一篇/);
  // A lone （一） is not a series, and neither is an unmarked title
  assert.equal(seriesNav('Introduction-to-optimize-hexo-blog'), '');
  assert.equal(seriesNav('Manifesto-for-Minimalist-Software-Engineers-CN'), '');
  // The compact bio closes the article: lazy avatar at default priority, same one-line description
  const footer = html.match(/<footer class="article-footer"[\s\S]*?<\/footer>/)?.[0] ?? '';
  assert.match(footer, /class="bio-avatar"[^>]*loading="lazy"/);
  assert.doesNotMatch(footer, /fetchpriority/);
  assert.match(footer, /<p class="bio-desc"[^>]*>写 Android、技术，也写生活。<\/p>/);
  assert.match(html, /<nav class="article-more" aria-label="继续阅读"[^>]*>\s*<a href="\/archive\/"[^>]*>全部归档<\/a>[\s\S]*?<a href="\/rss\.xml"[^>]*>RSS 订阅<\/a>/);
  // The site footer does not repeat those two links right below the article's own
  const siteFooter = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? '';
  assert.match(siteFooter, /© 2016–\d{4}\s*·\s*使用 <a href="https:\/\/astro\.build"/);
  assert.doesNotMatch(siteFooter, /全部归档|RSS 订阅/);
});

test('site shell links the archive and RSS from every page', () => {
  const html = readDist('index.html');
  const rss = readDist('rss.xml');
  const redirect = readDist('blog', 'lets-using-https', 'index.html');
  const rssLink = html.indexOf('<link rel="alternate" type="application/rss+xml" title="Blog.kt" href="/rss.xml"');

  // RSS autodiscovery in <head>; the feed reuses the site description
  assert.ok(rssLink > -1 && rssLink < html.indexOf('</head>'), 'RSS alternate link must sit in <head>');
  assert.match(rss, /<channel><title>Blog\.kt<\/title><description>写 Android、技术，也写生活。<\/description>/);
  // Footer: © 2016–YYYY · 全部归档 · RSS 订阅 · 使用 Astro 构建
  assert.match(html, /<footer class="site-footer[^"]*"[^>]*>[\s\S]*?© 2016–\d{4}\s*·\s*<a href="\/archive\/"[^>]*>全部归档<\/a>\s*·\s*<a href="\/rss\.xml"[^>]*>RSS 订阅<\/a>\s*·\s*使用 <a href="https:\/\/astro\.build"/);
  // Old /blog/ redirect pages paint the site paper and ink, dark mode included
  assert.match(redirect, /<meta name="color-scheme" content="light dark"/);
  assert.match(redirect, /prefers-color-scheme:\s*dark/);
});

test('code blocks use theme-aware token colours, scroll instead of wrapping, and keep the copy button reachable', () => {
  const html = readDist('intro-sparsearray', 'index.html');
  const config = readSource('astro.config.mjs');
  const css = readSource('src', 'styles', 'global.css');
  const articleSource = readSource('src', 'pages', '[slug].astro');
  const pre = cssBlock(css, '.prose pre');

  // Shiki emits var(--astro-code-*); global.css colours them for light and dark
  assert.match(config, /shikiConfig:\s*\{\s*theme:\s*'css-variables',\s*wrap:\s*false,?\s*\}/);
  assert.match(html, /<pre class="astro-code css-variables"/);
  assert.match(html, /style="color:var\(--astro-code-token-keyword\)/);
  assert.doesNotMatch(html, /<pre class="astro-code[^>]*white-space: pre-wrap/);
  assert.match(css, /--astro-code-foreground:\s+var\(--fg\)/);
  assert.match(css, /--astro-code-background:\s+var\(--code-bg\)/);
  assert.match(css, /--astro-code-token-comment:\s+oklch\(47% 0\.02 250\)/);
  assert.match(css, /html\.dark\s*\{[^}]*--astro-code-token-comment:\s+oklch\(71% 0\.015 250\)/);
  // Long lines scroll horizontally, -> stays two glyphs, wide formulas get a visible surface
  assert.match(pre, /white-space:\s*pre;/);
  assert.match(pre, /overflow-wrap:\s*normal/);
  assert.match(pre, /font-variant-ligatures:\s*none/);
  assert.match(css, /\.katex-display\s*\{[^}]*background:\s*var\(--code-bg\)/);
  // Inline-only $…$ math still ships the KaTeX stylesheet (without it every formula prints twice)
  assert.match(html, /katex\.min\.css/);
  // Copy button: visible on hover, keyboard focus and touch; a failed copy says 复制失败 in muted ink
  assert.match(css, /\.code-wrapper:hover \.copy-btn,\s*\.code-wrapper:focus-within \.copy-btn,\s*\.copy-btn:focus-visible\s*\{\s*opacity:\s*1/);
  assert.match(css, /@media \(hover: none\)\s*\{\s*\.copy-btn\s*\{\s*opacity:\s*1/);
  // ...and on touch the code starts below the resting button instead of under it
  assert.match(css, /@media \(hover: none\)\s*\{[^@]*\.code-wrapper > pre\s*\{\s*padding-top:\s*3\.5rem/);
  assert.match(css, /\.copy-btn\.is-error\s*\{[^}]*color:\s*var\(--fg-muted\)/);
  assert.match(articleSource, /复制失败/);
});

test('type system loads only the six used webfont weights and keeps a strict prose heading ladder', () => {
  const config = readSource('astro.config.mjs');
  const css = readSource('src', 'styles', 'global.css');

  // Outfit 400/600, IBM Plex Serif 400/600/700, JetBrains Mono 400; CSS never asks for an unloaded weight
  assert.match(config, /name: 'Outfit',[^}]*weights: \[400, 600\],/);
  assert.match(config, /name: 'IBM Plex Serif',[^}]*weights: \[400, 600, 700\],/);
  assert.match(config, /name: 'JetBrains Mono',[^}]*weights: \[400\],/);
  assert.doesNotMatch(readSourceTree('src'), /font-weight:\s*(?:500|550)\b/);
  // Prose is start-aligned and 17px on desktop; phones keep h2 > h3 > h4 (h4 used to outrank h3)
  assert.doesNotMatch(css, /text-align:\s*justify/);
  assert.match(css, /@media \(min-width: 768px\)\s*\{\s*\.prose\s*\{\s*font-size:\s*1\.0625rem/);
  assert.match(css, /\.prose h2 \{ font-size: 1\.25rem; \}\s*\.prose h3 \{ font-size: 1\.125rem; \}\s*\.prose h4 \{ font-size: 1rem; \}/);
});

before(() => {
  buildSite();
});
