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

// Every article page, as [slug, html].
function articlePages() {
  return readdirSync(distDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(distDir, entry.name, 'index.html')))
    .map((entry) => [entry.name, readDist(entry.name, 'index.html')])
    .filter(([, html]) => html.includes('itemprop="articleBody"'));
}

test('homepage opens on the wordmark and links, then lists recent posts and every year', () => {
  const html = readDist('index.html');

  assert.match(html, /WRITING \/ SINCE 2016/);
  assert.match(html, /<h1 class="wordmark"[^>]*>\s*<span class="sr-only"[^>]*>Blog\.kt，rosu 的博客<\/span>/);
  assert.match(html, /写 Android、技术，也写生活。/);
  assert.match(html, /<nav class="links hero__links" aria-label="站点"[^>]*>\s*<a href="\/archive\/"[^>]*>归档<\/a>\s*<a href="\/rss\.xml"[^>]*>rss<\/a>\s*<a href="https:\/\/github\.com\/rosuH"[^>]*>github\/rosuH<\/a>\s*<a href="https:\/\/rosuh\.me"[^>]*>rosuh\.me<\/a>/);

  // 最近: five rows, YYYY.MM, each with a line under its title; only the newest date is accented
  const recent = html.match(/<section class="recent"[\s\S]*?<\/section>/)[0];
  assert.equal(countMatches(recent, /<time class="row__date(?: row__date--now)?" datetime="[^"]+">\d{4}\.\d{2}<\/time>/g), 5);
  assert.equal(countMatches(recent, /row__date--now/g), 1);
  assert.equal(countMatches(recent, /<span class="row__desc">[^<]+<\/span>/g), 5);
  assert.match(recent, /<span class="row__desc">我关掉了 GitHub Copilot 自动补全<\/span>/);

  // 归档: one row per year that leads to that year on the archive page
  const years = html.match(/<section class="years"[\s\S]*?<\/section>/)[0];
  assert.match(years, /href="\/archive\/#archive-year-2021"[\s\S]*?6 篇/);
  assert.match(years, /href="\/archive\/#archive-year-2016"[\s\S]*?2 篇/);
  const archive = readDist('archive', 'index.html');
  for (const [, id] of years.matchAll(/href="\/archive\/#([^"]+)"/g)) assert.ok(archive.includes(`id="${id}"`), id);
});

test('archive lists every post under its year with MM.DD and its length', () => {
  const html = readDist('archive', 'index.html');
  const rows = countMatches(html, /class="row row--slim"/g);

  assert.match(html, /<h1 class="display display--short"[^>]*>归档<\/h1>/);
  assert.match(html, new RegExp(`${rows} 篇 / 2016-2026`));
  assert.equal(rows, articlePages().length);
  assert.equal(countMatches(html, /<time class="row__date" datetime="[^"]+">\d{2}\.\d{2}<\/time>/g), rows);
  assert.equal(countMatches(html, /<span class="row__count">\d+ 字<\/span>/g), rows);
  assert.match(html, /SparseArray 简介/);
  assert.match(html, /启用 HTTPS 札记/);
  // The header marks where the reader is
  assert.match(html, /<a href="\/archive\/" aria-current="page"[^>]*>归档<\/a>/);
});

test('article head states date and length above a title that breaks between words', () => {
  const html = readDist('2026-04-25-year-end-summary', 'index.html');
  const css = readSource('src', 'styles', 'global.css');
  const head = html.match(/<header class="article-header"[\s\S]*?<\/header>/)[0];

  assert.match(head, /<time datetime="2026-04-25T[^"]+" itemprop="datePublished"[^>]*>2026\.04\.25<\/time>\s*\/\s*\d+ 字/);
  assert.match(head, /<h1 class="display" itemprop="headline"[^>]*>年终总结的总结：2022-2025<\/h1>/);
  assert.match(cssBlock(css, '.display'), /word-break:\s*keep-all;\s*overflow-wrap:\s*anywhere/);
  // Tags sit on paper after the text, never on the painting
  for (const [slug, page] of articlePages()) {
    const tags = page.indexOf('class="article-tags"');
    assert.ok(tags === -1 || tags > page.indexOf('itemprop="articleBody"'), slug);
  }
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

test('404 page leads back into the content', () => {
  const html = readDist('404.html');

  assert.match(html, /<h1 class="display display--short"[^>]*>404<\/h1>/);
  assert.match(html, /<a href="\/"[^>]*>返回首页<\/a>\s*<a href="\/archive\/"[^>]*>全部归档<\/a>/);
  assert.equal(countMatches(html, /<li>\s*<a href="[^"]+" class="row"/g), 3);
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
  assert.match(headBeforeStyles, /background-color:\s*#e9e7e0/);
  assert.match(headBeforeStyles, /background-color:\s*oklch\(18% 0\.008 252\)/);
  // Cloudflare Rocket Loader rewrites scripts unless data-cfasync="false".
  assert.match(headBeforeStyles, /data-critical-theme-init[^>]*data-cfasync="false"|data-cfasync="false"[^>]*data-critical-theme-init/);
  assert.match(headBeforeStyles, /prefers-color-scheme:\s*dark/);
  assert.match(headBeforeStyles, /style\.backgroundColor/);
  // After load CSS owns the background: the colour literals live only in Layout
  assert.match(layoutSource, /window\.addEventListener\('load', \(\) => \{ root\.style\.backgroundColor = ''; \}/);
  assert.match(darkModeSource, /root\.style\.backgroundColor = ''/);
  assert.doesNotMatch(darkModeSource, /oklch\(/);
});

test('the sea is at the head and the foot of every page, and nothing is painted behind the text', () => {
  const css = readSource('src', 'styles', 'global.css');
  const pages = { 'index.html': 'home', 'archive/index.html': 'archive', '404.html': 'archive', '2021_summary/index.html': 'read' };

  for (const [page, picture] of Object.entries(pages)) {
    const html = readDist(...page.split('/'));
    const head = html.match(/<div class="sea-head[\s\S]*?<\/div>\s*<\/div>/)[0];
    const foot = html.match(/<footer class="sea-foot"[\s\S]*?<\/footer>/)[0];

    // Decoration: hidden from assistive tech, empty alt. The head is the LCP image, the foot is lazy
    assert.match(head, /^<div class="sea-head[^"]*" aria-hidden="true"/, page);
    assert.match(head, new RegExp(`src="/_astro/${picture}\\.[^"]+\\.webp"`), page);
    assert.match(head, /<img[^>]+ alt(?:=""|(?=[\s>]))/, page);
    assert.match(head, /loading="eager"/, page);
    assert.match(head, /fetchpriority="high"/, page);
    assert.match(head, /srcset="[^"]+960w, [^"]+1440w, [^"]+2160w"/, page);
    // The turning dot in the wordmark repaints every 90ms and starves async decoding
    assert.match(head, /decoding="sync"/, page);
    assert.match(foot, /<img[^>]+ alt(?:=""|(?=[\s>]))/, page);
    assert.match(foot, /<img[^>]+loading="lazy"/, page);
    assert.match(foot, /© 2016-\d{4} ROSU/, page);
    assert.match(foot, /<a href="\/archive\/"[^>]*>归档<\/a>\s*<a href="\/rss\.xml"[^>]*>rss<\/a>\s*<a href="https:\/\/astro\.build"[^>]*>Astro<\/a>/, page);

    // The brush mask is preloaded with the URL the page uses, in CORS mode like CSS masks
    const mask = html.match(/--sea-edge:\s*url\(([^)]+)\)/)[1];
    assert.match(html, new RegExp(`<link rel="preload" as="image" href="${mask}" crossorigin`), page);
    assert.ok(existsSync(join(distDir, mask)), mask);
  }

  // Paper is one flat colour: no texture, shadow or gradient outside the veil over the painting
  assert.doesNotMatch(css, /box-shadow|text-shadow|background-image|blur\(/);
  assert.equal(countMatches(css, /linear-gradient/g), countMatches(css, /--veil: linear-gradient/g));
  assert.match(css, /html\.dark \.sea-img\s*\{\s*filter:\s*brightness\(0\.56\) saturate\(0\.76\)/);
});

test('只看海 hides the page from assistive tech, fetches its picture lazily, and Esc brings the words back', () => {
  const html = readDist('2021_summary', 'index.html');
  const source = readSource('src', 'components', 'Tools.astro');

  assert.match(html, /<button type="button" class="tool tool--sea" id="sea-toggle" aria-label="只看海"/);
  assert.match(html, /<div class="sea-full" aria-hidden="true"[^>]*>\s*<img[^>]*loading="lazy"/);
  assert.match(source, /\.sea-full\s*\{\s*display:\s*none/);
  assert.match(source, /page\?\.toggleAttribute\('inert', on\)/);
  assert.match(source, /event\.key === 'Escape'/);
  assert.match(source, /'回到文字'/);
});

test('tokens match the design document, and every copy outside global.css matches the tokens', () => {
  const css = readSource('src', 'styles', 'global.css');
  const design = readSource('DESIGN.md');
  const token = (name, dark) => {
    const block = css.match(dark ? /html\.dark\s*\{([^}]*)\}/ : /:root\s*\{([^}]*)\}/)[1];
    return block.match(new RegExp(`--${name}:\\s+([^;]+);`))[1];
  };
  const names = ['paper', 'ink', 'soft', 'muted', 'accent', 'accent-strong', 'leaf', 'rule', 'code-bg', 'control', 'popover'];

  for (const name of names) {
    assert.ok(design.includes(`  ${name}: "${token(name)}"`), `${name}: ${token(name)}`);
    assert.ok(design.includes(`  ${name}-dark: "${token(name, true)}"`), `${name}-dark: ${token(name, true)}`);
  }
  for (const [theme, dark] of [['light', false], ['dark', true]]) {
    const giscus = readSource('public', 'giscus', `${theme}.css`);
    for (const name of ['paper', 'ink', 'muted', 'accent', 'accent-strong']) {
      assert.ok(giscus.includes(`--site-${name}: ${token(name, dark)};`), `giscus ${theme} --site-${name}`);
    }
  }
  // Old /blog/ redirect pages paint the site paper and ink, dark mode included
  const redirect = readDist('blog', 'lets-using-https', 'index.html');
  assert.match(redirect, /<meta name="color-scheme" content="light dark"/);
  for (const name of ['paper', 'ink']) {
    assert.ok(redirect.includes(token(name)) && redirect.includes(token(name, true)), `redirect ${name}`);
  }
  // Tokens of the earlier designs stay deleted
  assert.doesNotMatch(readSourceTree('src'), /--(?:sun|lift-shadow|fg|bg|avatar|support|divider)\b/);
});

test('one Latin typeface in two weights; Chinese keeps its own punctuation', () => {
  const config = readSource('astro.config.mjs');
  const css = readSource('src', 'styles', 'global.css');
  const html = readDist('index.html');
  const tree = readSourceTree('src', 'components') + readSourceTree('src', 'layouts') + css
    + readSource('src', 'pages', 'index.astro') + readSource('src', 'pages', '[slug].astro') + readSource('src', 'pages', 'archive.astro');

  assert.equal(countMatches(config, /provider: fontProviders/g), 1);
  assert.match(config, /name: 'IBM Plex Mono',[^}]*weights: \[400, 500\],/);
  assert.equal(countMatches(html, /<link rel="preload"[^>]*as="font"/g), 1);
  // 600 is only for Chinese bold in prose; the Latin beside it must not be a synthesised bold
  assert.deepEqual([...new Set(tree.match(/font-weight:\s*\d+/g))].sort(), ['font-weight: 400', 'font-weight: 500', 'font-weight: 600']);
  assert.equal(countMatches(tree, /font-weight:\s*600/g), 1);
  assert.match(css, /\.prose strong\s*\{\s*font-weight:\s*600/);
  assert.match(css, /font-synthesis-weight:\s*none/);
  assert.match(css, /font-family:\s*'CJK Punctuation';[^}]*unicode-range:\s*U\+B7, U\+2014, U\+2018-2019, U\+201C-201D, U\+2026/);
  assert.match(css, /--font-text:\s*'CJK Punctuation', var\(--font-mono\)/);
  // Prose is start-aligned and keeps h2 > h3 > h4 on phones too
  assert.doesNotMatch(css, /text-align:\s*justify/);
  assert.match(css, /\.prose h2 \{ font-size: 1\.375rem; \}\s*\.prose h3 \{ font-size: 1\.1875rem; \}\s*\.prose :is\(h4, h5, h6\) \{ font-size: 1\.03125rem; \}/);
});

test('closed overlays cannot be reached, and controls meet the touch target size', () => {
  const html = readDist('2026-04-25-year-end-summary', 'index.html');
  const articleSource = readSource('src', 'pages', '[slug].astro');
  const css = readSource('src', 'styles', 'global.css');

  // Lightbox: inert while closed; opened from a real button; no src until it opens
  assert.match(html, /id="img-lightbox"[^>]+aria-hidden="true"[^>]+inert/);
  assert.match(html, /<img class="img-lightbox__img" alt="" tabindex="0"[^>]*>/);
  assert.match(articleSource, /lightbox\.removeAttribute\('inert'\)/);
  assert.match(articleSource, /lightbox\.setAttribute\('inert', ''\)/);
  assert.match(articleSource, /lbImg\.removeAttribute\('src'\)/);
  assert.match(articleSource, /'\.media-figure:not\(\.livephoto\) \.media-zoom'/);

  assert.match(cssBlock(css, '.tool'), /width:\s*2\.75rem;\s*height:\s*2\.75rem/);
  assert.match(cssBlock(css, '.row'), /min-height:\s*2\.75rem/);
  assert.match(cssBlock(css, '.back-to-top'), /visibility:\s*hidden/);
  assert.match(cssBlock(css, '.back-to-top.is-visible'), /visibility:\s*visible/);
});

test('the table of contents is in the page from three headings up, before the text in reading order', () => {
  const linksOf = (html, open) => [...html.slice(html.indexOf(open)).match(/<ul class="toc-list"[\s\S]*?<\/ul>/)[0].matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);

  let withToc = 0;
  for (const [slug, html] of articlePages()) {
    const body = html.slice(html.indexOf('itemprop="articleBody"'), html.indexOf('aria-labelledby="next-title"'));
    const ids = [...body.matchAll(/<h[23] id="([^"]+)"/g)].map(([, id]) => id);
    const aside = html.indexOf('class="toc-aside"');
    assert.equal(aside !== -1, ids.length >= 3, `${slug}: ${ids.length} headings`);
    if (aside === -1) continue;
    withToc += 1;
    assert.ok(aside < html.indexOf('itemprop="articleBody"'), slug);
    assert.deepEqual(linksOf(html, 'class="toc-aside"'), ids, slug);
    assert.deepEqual(linksOf(html, 'id="toc-popover"'), ids, slug);
    assert.match(html, /<button type="button" class="tool tool--toc" popovertarget="toc-popover" aria-label="目录"/);
  }
  assert.ok(withToc > 10);

  // A jump updates the hash and hands focus to the heading
  const articleSource = readSource('src', 'pages', '[slug].astro');
  assert.match(articleSource, /history\.replaceState\(null, '', `#\$\{heading\.id\}`\)/);
  assert.match(articleSource, /heading\.focus\(\{ preventScroll: true \}\)/);
});

test('motion has a still version', () => {
  const css = readSource('src', 'styles', 'global.css');
  const homeSource = readSource('src', 'pages', 'index.astro');

  // The turning dot: stops under reduced motion and in hidden tabs, and is not read out
  assert.match(homeSource, /if \(!dot \|\| reduced\.matches \|\| document\.hidden\) return;/);
  assert.match(readDist('index.html'), /<span aria-hidden="true"[^>]*>Blog<span class="wordmark__dot"/);
  // Nothing enters by animation, so nothing can stay hidden waiting for one
  assert.doesNotMatch(readSourceTree('src', 'components') + css + homeSource, /@keyframes/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*\.row,[\s\S]*transition:\s*none/);
});

test('article media keep their captions, zoom buttons and responsive markup', () => {
  const html = readDist('2026-04-25-year-end-summary', 'index.html');
  const css = readSource('src', 'styles', 'global.css');

  assert.doesNotMatch(html, /__ASTRO_IMAGE_/);
  // A caption-like alt prints below the image (aria-hidden: the alt and the zoom label already say it)
  assert.match(html, /<figure class="media-figure"><button type="button" class="media-zoom" aria-label="查看大图：澳门大三巴牌坊"><picture>[\s\S]*?<\/picture><\/button><figcaption aria-hidden="true">澳门大三巴牌坊<\/figcaption><\/figure>/);
  // Live Photo: no zoom button (the LIVE badge is its control); the caption is the figure's last child
  const livePhoto = html.match(/<figure class="livephoto[^"]*"[^>]*>[\s\S]*?<\/figure>/)?.[0] ?? '';
  assert.match(livePhoto, /<\/div><figcaption aria-hidden="true">玻璃茶壶和一杯泡好的绿茶<\/figcaption><\/figure>$/);
  assert.doesNotMatch(livePhoto, /media-zoom/);
  // Layout.astro resets .livephoto to margin 0; the figure rule has to win or the caption runs into the next line
  assert.match(cssBlock(css, '.media-figure.livephoto'), /margin:\s*2rem 0/);
  assert.match(css, /--content-width:\s+680px/);
  assert.doesNotMatch(cssBlock(css, '.media-figure figcaption'), /position:\s*absolute|text-overflow/);
});

test('an article ends with the next reads, series first, then the comments', () => {
  const next = (slug) => {
    const html = readDist(slug, 'index.html');
    const nav = html.match(/<nav class="article-next"[\s\S]*?<\/nav>/)?.[0] ?? '';
    assert.ok(html.indexOf('class="article-next"') < html.indexOf('class="comments"'), slug);
    return [...nav.matchAll(/<a href="([^"]+)"[\s\S]*?<span class="row__desc">([^<]+)<\/span>/g)].map(([, href, desc]) => `${desc} ${href}`);
  };

  assert.equal(next('lets-using-https')[0], '同系列下一篇 /lets-using-https-2/');
  assert.equal(next('lets-using-https-2')[0], '同系列上一篇 /lets-using-https/');
  assert.equal(next('using-viewpager-to-make-a-banner-1')[0], '同系列下一篇 /using-viewpager-to-make-a-banner-2/');
  assert.equal(next('custom-viewgroup-1-cons-and-pros')[0], '同系列下一篇 /custom-viewgroup-2-initialization-measure-and-layout/');
  // A lone （一） is not a series, and neither is an unmarked title
  assert.doesNotMatch(next('Introduction-to-optimize-hexo-blog').join(), /同系列/);
  assert.doesNotMatch(next('Manifesto-for-Minimalist-Software-Engineers-CN').join(), /同系列/);
  // The same post is never offered twice, and every article offers something
  for (const [slug] of articlePages()) {
    const hrefs = next(slug).map((line) => line.split(' ')[1]);
    assert.ok(hrefs.length > 0, slug);
    assert.equal(new Set(hrefs).size, hrefs.length, slug);
  }
});

test('RSS is discoverable from every page and reuses the site description', () => {
  const html = readDist('index.html');
  const rssLink = html.indexOf('<link rel="alternate" type="application/rss+xml" title="Blog.kt" href="/rss.xml"');

  assert.ok(rssLink > -1 && rssLink < html.indexOf('</head>'), 'RSS alternate link must sit in <head>');
  assert.match(readDist('rss.xml'), /<channel><title>Blog\.kt<\/title><description>写 Android、技术，也写生活。<\/description>/);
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
  assert.match(css, /--astro-code-foreground:\s+var\(--ink\)/);
  assert.match(css, /--astro-code-background:\s+var\(--code-bg\)/);
  // Long lines scroll horizontally, -> stays two glyphs, wide formulas get a visible surface
  assert.match(pre, /white-space:\s*pre;/);
  assert.match(pre, /overflow-wrap:\s*normal/);
  assert.match(pre, /font-variant-ligatures:\s*none/);
  assert.match(css, /\.katex-display\s*\{[^}]*background:\s*var\(--code-bg\)/);
  // Inline-only $…$ math still ships the KaTeX stylesheet (without it every formula prints twice)
  assert.match(html, /katex\.min\.css/);
  // Copy button: visible on hover, keyboard focus and touch, where the code starts below it
  assert.match(css, /\.code-wrapper:hover \.copy-btn,\s*\.code-wrapper:focus-within \.copy-btn,\s*\.copy-btn:focus-visible\s*\{\s*opacity:\s*1/);
  assert.match(css, /@media \(hover: none\)\s*\{\s*\.copy-btn\s*\{\s*opacity:\s*1[^@]*\.code-wrapper > pre\s*\{\s*padding-top:\s*3\.75rem/);
  assert.match(css, /\.copy-btn\.is-error\s*\{[^}]*color:\s*var\(--muted\)/);
  assert.match(articleSource, /已复制/);
  assert.match(articleSource, /复制失败/);
});

before(() => {
  buildSite();
});

test('the coastal study ships its camera scene and every local texture', () => {
  const html = readDist('coast', 'index.html');
  assert.match(html, /<canvas\b/);
  assert.match(html, /type="range"[^>]*max="9\.05"/);
  for (const name of ['bank', 'east-palm', 'west-palm', 'horizon', 'mangrove', 'sky', 'water', 'poster']) {
    assert.equal(readFileSync(join(distDir, 'coast', name + '.webp')).toString('ascii', 8, 12), 'WEBP');
  }
});
