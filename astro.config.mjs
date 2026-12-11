// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeMedia from './src/utils/rehype-media.mjs';
import remarkDemoteHeadings from './src/utils/remark-demote-headings.mjs';
import remarkMedia from './src/utils/remark-media.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://blog.rosuh.me',
  cacheDir: '.cache/astro',

  // Internal links prefetch on hover — near-instant reading-to-reading navigation.
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },

  // Self-hosted, subset Latin webfonts (stable Fonts API in Astro 6). The site is
  // Chinese-primary (body/headings fall back to system CJK), so these only style
  // the minority Latin runs; we keep the payload minimal and same-origin.
  // 只加载 CSS 实际用到的 6 个字重（sans 400/600，衬线 400/600/700，mono 400）；
  // CSS 里的 500/550 已改写为这些字重，避免浏览器合成粗体或多下载文件。
  // `fallbacks` 就是生成的 --font-* 变量里真正生效的字体栈（global.css 里
  // var() 的备用列表只在变量缺失时才用到），所以 CJK 回退要写在这里：
  // 'Songti SC' 排在 'STSong' 前，让苹果平台的中文衬线标题拿到真正的粗体。
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Outfit',
      cssVariable: '--font-outfit',
      weights: [400, 600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', '-apple-system', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'IBM Plex Serif',
      cssVariable: '--font-ibm-plex-serif',
      weights: [400, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Iowan Old Style', 'Baskerville', 'Songti SC', 'STSong', 'serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Fira Code', 'Courier New', 'monospace'],
    },
  ],

  // Astro 7 默认 `compressHTML: 'jsx'`（JSX 空白语义）。本站的内联内容都放在独立
  // 的 <span>/<a> 或属性里，没有「文本 <标签> 文本」同行的 JSX 模式，因此 JSX
  // 压缩不会合并相邻词；采用默认值是刻意的最终选择（不是兼容性妥协）。
  // 依据：npm test 全绿 + 对渲染后的 index/article HTML 做了人工抽检，无缺空格。
  // 如未来出现 JSX 行内拼接，应在模板里加显式空格/排版，而不是回退 compressHTML。

  markdown: {
    // 代码高亮（Astro 内置 Shiki）。'css-variables' 让 Astro 用
    // createCssVariablesTheme（前缀 --astro-code-）输出 var(--astro-code-*)，
    // 颜色由 global.css 按浅色/深色分别定义，这里不写任何颜色。
    // wrap: false：长行不折行，横向滚动（Shiki 会给 <pre> 加 overflow-x: auto）。
    shikiConfig: {
      theme: 'css-variables',
      wrap: false,
    },
    // Astro 7：Markdown 默认处理器是 Satteri，但它使用全新的 visitor 插件
    // API，无法承载本站媒体管线所需的 MDAST/HAST 深度改写，也不渲染 KaTeX
    // （Satteri 只输出 <code class="language-math"> 原文）。因此刻意图保留
    // unified() 处理器作为兼容方案（决策过程见提交 df08e50）。等 Satteri 到 1.x、能在 visitor
    // 里替换父节点（rehype-media 的 figure 提升要用）并能出 KaTeX HTML 时再评估迁移。
    // remark/rehype 插件传入方式与 Astro 6 完全一致（数学公式 + 媒体管线）。
    // 文章只用 .md（没有 .mdx，也就没有装 @astrojs/mdx），这个 unified 处理器是
    // 文章唯一的渲染路径。
    // remarkDemoteHeadings：正文里只要用了 # 做章节，就把全部标题整体降一级。
    processor: unified({
      remarkPlugins: [remarkMath, remarkDemoteHeadings, remarkMedia],
      rehypePlugins: [rehypeMedia, [rehypeKatex, { strict: false }]],
    }),
  },

  // 构建输出
  output: 'static',
});
