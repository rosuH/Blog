---
name: Blog.kt
description: 写 Android、技术，也写生活。
colors:
  paper: "#e9e7e0"
  ink: "#17181b"
  soft: "#263137"
  muted: "#3c4647"
  accent: "#2e3e86"
  accent-strong: "#1f2b63"
  leaf: "#2f5636"
  comment: "#566060"
  rule: "rgb(23 24 27 / 0.16)"
  code-bg: "rgb(23 24 27 / 0.055)"
  control: "#f1f3e8"
  popover: "#f4f1e6"
  paper-dark: "oklch(18% 0.008 252)"
  ink-dark: "oklch(94% 0.01 95)"
  soft-dark: "#f0f2eb"
  muted-dark: "#d7ded8"
  accent-dark: "oklch(78% 0.09 250)"
  accent-strong-dark: "oklch(86% 0.06 250)"
  leaf-dark: "oklch(83% 0.08 150)"
  comment-dark: "oklch(72% 0.012 200)"
  rule-dark: "oklch(94% 0.01 95 / 0.16)"
  code-bg-dark: "oklch(94% 0.01 95 / 0.075)"
  control-dark: "#1c2a2d"
  popover-dark: "#1c2629"
typography:
  wordmark:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "clamp(4.25rem, 14vw, 10.5rem)"
    fontWeight: 500
    lineHeight: 0.92
    letterSpacing: "-0.05em"
  display:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "clamp(1.875rem, 3.7vw, 3.25rem)"
    fontWeight: 500
    lineHeight: 1.32
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "1.625rem"
    fontWeight: 500
    lineHeight: 1.45
  title:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1.45
  body:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.95
  label:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    letterSpacing: "0.28em"
  facts:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    letterSpacing: "0.14em"
  code:
    fontFamily: "IBM Plex Mono, system CJK sans, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.8
rounded:
  none: "0"
  control: "999px"
spacing:
  wrap: "1020px"
  content-width: "680px"
  toc-gap: "44px"
components:
  post-row:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    padding: "16px 14px"
  post-row-hover:
    textColor: "{colors.accent}"
    padding: "16px 14px 16px 22px"
  tool-button:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "2.75rem"
  toc-popover:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    width: "20rem"
  prose-link:
    textColor: "{colors.accent}"
  code-block:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.none}"
    padding: "20px 22px"
---

# Design System: Blog.kt

## Overview

**Creative North Star: "The Sea at Both Ends"**

The blog belongs to the same place as [rosuh.me](https://rosuh.me/): a painted shore, a grey paper, one monospaced face, thin rules. On the homepage the painting fills the screen. Here the reader comes to read, so the painting is held at the two ends of the page. Every page opens on a band of sea, closes on a band of shore, and between them there is only paper and words.

The painting meets the paper along a dry-brush edge, as if someone stopped painting there. Above the edge sit the few words that introduce the page: a line of facts, the title, the site links. Below it nothing is painted, nothing moves and nothing is tinted. Dark mode is the same shore after sunset: the painting is dimmed, and the paper goes to near-black.

**Key Characteristics:**
- The sea is at the head and the foot of the page. Body text, lists, code, TOC and comments are always on plain paper.
- One typeface, IBM Plex Mono in two weights. Chinese is set in the reader's own system sans.
- One accent, ink blue. It means "newest", "you are here" or "you can act on this".
- Structure comes from 1px rules and space. No cards, no shadows, no rounded boxes.
- Pixel icons on an 8×8 grid, shared with rosuh.me.
- Plain, short Chinese labels.

## Colors

Values come from rosuh.me. All neutrals lean slightly green-grey, like the painting.

- **Paper** (`paper`): the page. Also the colour of the brush edge, so painting and page join without a seam.
- **Ink** (`ink`): body text, titles, headings.
- **Soft** (`soft`): the introductory sentence on home and the epigraph.
- **Muted** (`muted`): labels, facts lines, dates, row descriptions, captions, the TOC at rest.
- **Ink Blue** (`accent`): prose links, the newest row and year, the current TOC item, hover and focus states, code keywords.
- **Deep Blue** (`accent-strong`): prose links on hover.
- **Leaf** (`leaf`): strings and constants in code, nowhere else.
- **Rule** (`rule`): every line on the page.
- **Code Paper** (`code-bg`): code blocks, inline code, display formulas, image placeholders.
- **Control** (`control`): the surface of round tool buttons, so an icon stays legible over the painting and over text.
- **Popover** (`popover`): the table of contents on narrow screens.

The code theme is Shiki `css-variables` (prefix `--astro-code-`, `wrap: false`): keywords and links take the accent, strings and constants take leaf, comments take `comment`, punctuation takes muted, everything else is ink.

### The painting
- **Light:** shown as rendered.
- **Dark:** `brightness(0.56) saturate(0.76)` on the image. There is no second set of pictures.
- **Veil:** a warm wash from the left (light) or a dark one (dark) lies between the painting and the words in the head. On phones it runs from the top down, because the words span the full width.

### Named Rules
**The Plain Paper Rule.** Nothing is painted behind running text. If a list or a paragraph would start inside the band, move the text down, not the painting.

**The One Accent Rule.** Blue is the only hue in the interface. Tags, dates and labels that cannot be clicked are muted.

**The Token-Only Rule.** Colours come from the custom properties in `global.css`. Literals exist in three places that cannot read them: the critical `<head>` in `Layout.astro`, the `/blog/` redirect pages, and the giscus themes in `public/giscus/`. Change a token and change those with it.

**The Contrast Rule.** Text is at least 4.5:1 against what is really behind it, painting and veil included; titles of 24px and up at least 3:1. Check the head and the foot in both themes whenever a picture or a crop changes.

## Typography

**Only face:** IBM Plex Mono, 400 and 500, latin subset. **Chinese:** the system sans (PingFang SC, Noto Sans CJK SC, Microsoft YaHei), chosen on purpose, because a Chinese webfont costs more than the rest of the page together.

Both faces can draw quotation marks, dashes, ellipses and the middle dot. A small `@font-face` over local Chinese fonts (`CJK Punctuation`, limited by `unicode-range`) goes first in the text stack, so `“”`, `——`, `……` and `·` stay full width. Code does not use it.

### Hierarchy
- **Wordmark** (500, clamp 68–168px, 0.92): `Blog.kt` on home. The dot is a small braille spinner in accent.
- **Display** (500, clamp 30–52px, 1.32): the article title, at most 15em wide. The archive title is larger, clamp 52–96px.
- **Headline** (500; h2 26px, h3 20px, h4 17px; 22, 19 and 16.5px at ≤640px): headings inside an article. A post that uses `#` headings is demoted one level at build time, so the title stays the only `h1`.
- **Title** (500, 17px, 1.45): rows on home and at the end of an article. Archive rows are 16px at 400.
- **Body** (400, 17px / 1.95; 16.5px at ≤640px): prose, start-aligned, in a 680px column.
- **Label** (400, 12px, 0.28em): section names: 最近, 归档, 接着读, 评论. They are real headings.
- **Facts** (400, 13px, 0.14em): the line above a title.
- **Row description, TOC, links** 14px; **caption, count** 13px; **footer** 12px. Nothing is smaller than 12px.
- **Code** (400, 14px, 1.8): ligatures off.

### Named Rules
**The Two Weights Rule.** 400 and 500 are the only webfont weights. `strong` asks for 600 so that Chinese bold is visible, with `font-synthesis-weight: none` so the Latin beside it is Medium and not a smeared fake.

**The Whole Word Rule.** Titles use `word-break: keep-all` with `overflow-wrap: anywhere`, so Chinese breaks at spaces and punctuation, not inside 「初始化」.

**The Date Rule.** Dates are written with dots: `YYYY.MM.DD` on an article, `YYYY.MM` in rows on home and after an article, `MM.DD` in the archive under its year. Machine formats (ISO `datetime`, RSS) are separate.

**The Facts Line Rule.** The line above a title states facts: date and length on an article, count and span on the archive, `WRITING / SINCE 2016` on home. It is not a place for a category name or a slogan.

## Layout

- **Wrap:** 1020px including `clamp(16px, 4vw, 40px)` side padding.
- **Head band:** full width, 680px high on home and 520px elsewhere. At ≤640px the height is × 0.66 + 10px.
- **Foot band:** full width, `clamp(360px, 38vw, 560px)`, 40px after the last content. The footer line sits on it: `© 2016-YYYY ROSU`, then 归档, rss and Astro.
- **Home:** facts line, wordmark, one sentence, site links in the band; then 最近 (five rows), 归档 (one row per year) and the epigraph on paper.
- **Article:** `Blog.kt / 归档 / rss`, then facts and title in the band; then prose in 680px with the TOC beside it.
- **After an article:** tags (plain muted text on paper, never on the painting), 接着读 (the next or previous part of the series first, then the older and the newer post), 评论.
- **Archive:** facts, 归档, then one group per year, newest first.
- **404:** the archive band, `404`, two links and three recent rows.
- **Breakpoints:** 640px (phone type, stacked descriptions, short band), 1020px (TOC beside the text, or behind a button).
- **Targets:** every control and list link is at least 2.75rem (44px) tall.

## Elevation & Depth

Everything is flat. There are no shadows and no blur. The one layer above the page is the round tool buttons and the TOC popover, separated by their own surface and, for the popover, a 1px rule.

## Shapes

Corners are square: code, images, popover, rows. Only the tool buttons are round (999px). The brush edge is the one irregular shape; it is a mask filled with the paper colour, never a picture of paper.

## Components

### Sea band (`SeaHead.astro`, `SeaFoot.astro`)
Still pictures of the shore scene on rosuh.me, from different camera positions, one for each kind of page. They live in `src/images/sea/`.
- **Decorative:** empty `alt`, `aria-hidden`, no pointer events. Pages read the same without them.
- **Loading:** the head picture is the largest thing on screen, so it loads eagerly at high priority with responsive widths. The foot picture is lazy.
- **Edge:** picture and veil stop 8px before the edge of the band and the brush mask covers the join. Without that a hairline shows at some zoom levels.
- **Crop:** the left side of every head picture is calm water or sky. Palms and rocks belong on the right.

### Tool buttons
Up to three 44px round buttons, fixed at the top right, 6px apart, 12px from the corner: 目录 (articles below 1020px), 只看海, theme.
- **Rest:** Control surface, ink icon at 68%. **Hover / focus:** full ink, up 1px.
- **Below 1180px**, where they would cover the text column, they slide away while the reader scrolls down and return on the first scroll up. They stay while one of them has keyboard focus.
- **Theme:** cycles 浅色 → 深色 → 跟随系统. The accessible name reads `主题：{当前}，点按切换到{下一个}`. A cycle is not a toggle, so there is no `aria-pressed`.
- **只看海:** hides the words and shows the whole painting. The page behind is `inert`; the button (now 回到文字) or Esc brings the words back. The full picture is only fetched the first time.
- **Back to top** is the same button at the bottom right of articles, shown after 600px. While hidden it is `visibility: hidden`.

### Post row
A grid of date, title with description, and arrow, between 1px rules.
- **Hover / focus:** the row indents 8px, a 13% accent wash runs in from the left over 0.5s, the title turns accent, and a pixel arrow appears.
- **Description:** the post's own summary, or its first paragraph. One line with an ellipsis; two lines on phones.
- **Slim row** (archive): `MM.DD`, title, `N 字`.

### Table of contents
Shown from three headings up. Beside the text it is sticky behind a 1px rule on its left; h3 items are indented; the current one is accent at 500. Below 1020px the same list opens as a native popover from the 目录 button: Esc or a tap outside closes it, and focus returns to the button. A jump updates the hash and moves focus to the heading.

### Prose
- **Links:** accent text with a 1px underline at 45%, full on hover and focus. External links carry a small `↗`.
- **Quotes:** a 2px accent rule on the left and soft text.
- **Code block:** Code Paper, a rule above and below, scrolls sideways, never wraps. The copy button appears on hover and focus, always on touch, and answers 已复制 or 复制失败.
- **Images:** square, inside the column. Caption below at 13px, repeating the alt text and therefore `aria-hidden`; left out when the alt is empty, a placeholder or a filename. A standalone image opens the lightbox from a real button.
- **Live Photo:** plays on hover; under reduced motion it plays on tap.

### Comments
giscus with its own light and dark theme in the site's colours, loaded when the section comes near.

## Motion

- Hover and focus feedback: 160–500ms, `cubic-bezier(0.34, 0, 0.18, 1)`.
- The braille dot in the wordmark turns at 90ms per frame, as on rosuh.me. It is the only thing that keeps moving: one glyph, `aria-hidden`, still under reduced motion and in hidden tabs.
- The paintings are still. Pages have no entrance animation and nothing waits for a script to appear.
- `prefers-reduced-motion` removes every transition listed here.

## Do's and Don'ts

### Do:
- **Do** look at rosuh.me first when something new is needed, and use its values.
- **Do** keep the painting at the head and the foot, and the words on paper.
- **Do** check a new picture with the longest title, on a phone, in both themes.
- **Do** use short, plain Chinese labels: 最近, 归档, 接着读, 评论, 目录, 只看海, 回到文字, 同系列下一篇, 上一篇, 返回首页.
- **Do** write alt text that also works as a caption, or leave it empty for decoration.
- **Do** keep targets at 44px, the skip link working, and the page usable without scripts.

### Don't:
- **Don't** put a painting, a tint or a texture behind running text.
- **Don't** add shadows, gradients (the veil excepted), rounded cards or a second accent.
- **Don't** add a serif, a second Latin face, or a Chinese webfont.
- **Don't** animate the sea on reading pages.
- **Don't** justify text, and don't let prose wrapping rules reach code.
- **Don't** use colour as the only cue for a link in prose.
- **Don't** hard-code theme colours outside the places named in the Token-Only Rule.
