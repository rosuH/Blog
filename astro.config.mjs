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

  // Self-hosted Latin subset (Fonts API). 全站只有一种西文字体、两个字重；中文用读者
  // 系统里的黑体，不下载中文字体。`fallbacks` 就是生成的 --font-plex-mono 里真正生效的
  // 字体栈，所以 CJK 回退写在这里。中文标点另有一条 @font-face，见 global.css。
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-plex-mono',
      weights: [400, 500],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-monospace', 'PingFang SC', 'Noto Sans CJK SC', 'Noto Sans SC', 'Microsoft YaHei', 'monospace'],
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
    // unified() 处理器作为兼容方案——详见 docs/adr/0001-astro-7-markdown-pipeline.md。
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
