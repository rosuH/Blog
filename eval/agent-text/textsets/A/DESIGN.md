---
name: Blog.kt
description: 写 Android、技术，也写生活。
colors:
  sun: "oklch(44% 0.11 70)"
  sun-strong: "oklch(36% 0.12 66)"
  paper: "oklch(98% 0.006 85)"
  ink: "oklch(20% 0.015 250)"
  fg-muted: "oklch(49% 0.016 250)"
  fg-subtle: "oklch(54% 0.012 250)"
  code-bg: "oklch(95.6% 0.01 82)"
  border: "oklch(89% 0.01 80)"
  control-paper: "color-mix(in oklab, oklch(44% 0.11 70) 5%, oklch(98% 0.006 85))"
  sun-dark: "oklch(76% 0.1 80)"
  sun-strong-dark: "oklch(83% 0.08 82)"
  paper-dark: "oklch(18.5% 0.012 252)"
  ink-dark: "oklch(95% 0.007 88)"
  fg-muted-dark: "oklch(77% 0.012 88)"
  fg-subtle-dark: "oklch(66% 0.012 88)"
  code-bg-dark: "oklch(24.5% 0.012 250)"
  border-dark: "oklch(29% 0.012 250)"
  control-paper-dark: "color-mix(in oklab, oklch(76% 0.1 80) 8%, oklch(18.5% 0.012 252))"
  paper-morning: "oklch(98.3% 0.004 240)"
  code-bg-morning: "oklch(95.9% 0.005 240)"
  paper-dusk: "oklch(97.2% 0.02 82)"
  sun-dusk: "oklch(46% 0.13 64)"
  code-bg-dusk: "oklch(94.9% 0.017 80)"
  code-comment: "oklch(47% 0.02 250)"
  code-string: "oklch(42% 0.07 145)"
  code-constant: "oklch(40% 0.09 45)"
  code-function: "oklch(38% 0.07 255)"
  code-parameter: "oklch(32% 0.02 250)"
  code-punctuation: "oklch(45% 0.015 250)"
  code-comment-dark: "oklch(71% 0.015 250)"
  code-string-dark: "oklch(80% 0.07 145)"
  code-constant-dark: "oklch(82% 0.08 60)"
  code-function-dark: "oklch(80% 0.06 255)"
  code-parameter-dark: "oklch(88% 0.01 250)"
  code-punctuation-dark: "oklch(68% 0.012 250)"
typography:
  display:
    fontFamily: "IBM Plex Serif, Georgia, Songti SC, STSong, serif"
    fontSize: "2.6rem"
    fontWeight: 700
    lineHeight: 1.05
  headline:
    fontFamily: "Outfit, system-ui, -apple-system, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "IBM Plex Serif, Iowan Old Style, Baskerville, Songti SC, STSong, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Outfit, system-ui, -apple-system, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.85
  label:
    fontFamily: "JetBrains Mono, Fira Code, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    letterSpacing: "0.14em"
  date:
    fontFamily: "JetBrains Mono, Fira Code, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    fontFeature: "\"tnum\""
  code:
    fontFamily: "JetBrains Mono, Fira Code, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  caption:
    fontFamily: "Outfit, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
rounded:
  code-inline: "3px"
  media: "4px"
  surface: "6px"
  pill: "999px"
spacing:
  content-width: "700px"
  media-width: "980px"
  caption-pad: "0.75rem"
components:
  quiet-control:
    backgroundColor: "{colors.control-paper}"
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.pill}"
    size: "2.75rem"
  quiet-control-hover:
    textColor: "{colors.sun}"
  copy-button:
    backgroundColor: "{colors.control-paper}"
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.pill}"
    size: "2.75rem"
  theme-toggle:
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.pill}"
    size: "2.75rem"
  theme-toggle-hover:
    textColor: "{colors.sun}"
  prose-link:
    textColor: "{colors.sun}"
  prose-link-hover:
    textColor: "{colors.sun-strong}"
  code-block:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.surface}"
    padding: "1rem"
  inline-code:
    backgroundColor: "{colors.code-bg}"
    rounded: "{rounded.code-inline}"
    padding: "0.125em 0.375em"
  media-caption:
    textColor: "{colors.fg-muted}"
    typography: "{typography.caption}"
  post-title:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  post-date:
    textColor: "{colors.fg-muted}"
    typography: "{typography.date}"
---

# Design System: Blog.kt

## Overview

**Creative North Star: "The Sunlit Wall"**

The site is a warm paper wall in afternoon sun. Ink sits on it in near-monochrome, and the only colour is the amber of the light itself. The sun stands at the upper right, so anything the reader touches lifts toward it and casts a small shadow down and to the left. The wall keeps time: in the light theme the paper cools a little in the morning and warms at dusk, following the reader's own clock. Dark mode is the same wall at night, lit by a moon.

Reading comes first. The 700px column is clean paper: no ornament, no motion, no texture beyond the paper's own grain. Titles are set in a serif, dates in a mono, body text in a quiet sans that hands Chinese over to the system's CJK faces. The one ornament, a shoreline set in stippled ASCII from 1-bit dither frames, lives only in the page margins and drifts there for as long as the page is on screen.

The tools are deliberate and few: a mobile TOC drawer, a lightbox, Live Photos that play on hover, copy buttons on code. Every one of them is a paper pill or a plain text link, keyboard-reachable, with a 44px target.

**Key Characteristics:**
- One accent (amber), used for links and interactive states only.
- Light from the upper right: lift shadows fall lower-left, always offset, never a halo.
- Serif titles, mono dates, sans body; six loaded webfont weights in total.
- Paper that changes with the reader's local time (light theme).
- Decoration confined to the margins by a mask; its motion is a slow continuous drift, and a still frame under reduced motion.
- Plain, short Chinese labels.

## Colors

A near-monochrome ink-on-paper palette with a single sunlight amber; every neutral carries a faint cool (ink) or warm (paper) tint, never pure gray.

### Primary
- **Sunlight Amber** (`sun`, dark `sun-dark`): the link colour. Prose links, the active TOC item, archive years that are links, and controls in their hover / focus / pressed state. Text that is not interactive never takes it.
- **Deep Amber** (`sun-strong`, dark `sun-strong-dark`): link hover in prose; keywords and links in light-theme code.

### Neutral
- **Warm Paper** (`paper`, dark `paper-dark`): the page itself (`--bg`). Also exposed as `--paper`.
- **Ink** (`ink`, dark `ink-dark`): body text, titles, headings (`--fg`).
- **Muted Ink** (`fg-muted`, dark `fg-muted-dark`): dates, captions, article tags, non-link years, the footer, bio links at rest, controls at rest (`--control-ink`).
- **Subtle Ink** (`fg-subtle`, dark `fg-subtle-dark`): the quietest text that must still read at 4.5:1 or better, such as the TOC heading, the `· · ·` dividers and the article end mark. It is visibly lighter than Muted Ink, not a duplicate of it.
- **Code Paper** (`code-bg`, dark `code-bg-dark`): code blocks, inline code, and the scrollable KaTeX display surface.
- **Hairline** (`border`, dark `border-dark`): table rules and the thumbs of the thin themed scrollbars on code, KaTeX and tables.
- **Control Paper** (`control-paper`, dark `control-paper-dark`): the surface of floating paper-pill controls (`--control-paper`).

### Time of day (light theme only)
The reader's local hour sets `data-daytime` on `<html>`:
- **Morning** (05:00–11:00): `paper-morning` and `code-bg-morning`, a cooler, brighter paper.
- **Dusk** (16:00–19:00): `paper-dusk`, `sun-dusk` and `code-bg-dusk`, a warmer paper and amber. The ASCII shoreline also takes `sepia(0.12) saturate(1.04)`.
- **Otherwise** the base tokens apply. Dark mode does not change with the hour.

### Code palette
Shiki runs the `css-variables` theme (prefix `--astro-code-`, `wrap: false`). The variables are defined on `:root` and `html.dark`:

| Variable | Light | Dark |
|---|---|---|
| `--astro-code-foreground` | `ink` (`var(--fg)`) | `ink-dark` (`var(--fg)`) |
| `--astro-code-background` | `code-bg` (`var(--code-bg)`) | `code-bg-dark` (`var(--code-bg)`) |
| `--astro-code-token-comment` | `code-comment` | `code-comment-dark` |
| `--astro-code-token-keyword` | `sun-strong` (`var(--sun-strong)`) | `sun-dark` (`var(--sun)`) |
| `--astro-code-token-string` | `code-string` | `code-string-dark` |
| `--astro-code-token-string-expression` | `code-string` | `code-string-dark` |
| `--astro-code-token-constant` | `code-constant` | `code-constant-dark` |
| `--astro-code-token-function` | `code-function` | `code-function-dark` |
| `--astro-code-token-parameter` | `code-parameter` | `code-parameter-dark` |
| `--astro-code-token-punctuation` | `code-punctuation` | `code-punctuation-dark` |
| `--astro-code-token-link` | `sun-strong` (`var(--sun-strong)`) | `sun-dark` (`var(--sun)`) |

Comments are 4.5:1 or better on Code Paper in both themes.

### Named Rules
**The One Sun Rule.** Amber is the only hue on the page, and it means "you can act on this". Tags, labels, dates and non-link years are Muted Ink.

**The Token-Only Rule.** Colours come from the custom properties above. The only theme-colour literals live in the critical `<head>` of `Layout.astro`, which paints before the stylesheet loads and hands over to CSS on `load`. Deleted tokens stay deleted: `--avatar-blue`, `--avatar-blue-bright`, `--avatar-peach`, `--support`, `--support-soft`, `--support-border`, `--divider-warm`, `--divider-soft`, `--accent-soft`.

## Typography

**Display Font:** IBM Plex Serif (with Georgia, then Songti SC and STSong for real CJK bold)
**Body Font:** Outfit (with system-ui; Chinese falls to the system CJK face)
**Label/Mono Font:** JetBrains Mono (with Fira Code)

**Character:** A bookish serif for anything you would find in a table of contents, a plain geometric sans for reading, and a mono that only ever carries data: dates, labels, code.

### Hierarchy
- **Display** (700, 2.6rem desktop / 2.25rem at ≤640px, 1.05): the article title. `word-break: keep-all` keeps Chinese words whole and `text-wrap: balance` evens the lines. The archive and 404 `h1` also use the serif at 700.
- **Headline** (Outfit 600; h2 1.75rem, h3 1.375rem, h4 1.125rem on desktop; 1.25rem, 1.125rem and 1rem at ≤640px; 1.25): section headings inside an article. If a post's body uses `#` headings, every heading in that post is demoted one level at build time, so the title stays the page's only `h1`.
- **Title** (IBM Plex Serif 600; 1.25rem in lists, 1.5rem for featured rows and archive years, 1.125rem in archive rows; 1.4): post titles in lists, series and post-navigation titles, archive years.
- **Body** (Outfit 400; 17px at ≥768px, 16px below; 1.85; `text-align: start`): article prose in the 700px column. No justification, `text-wrap: pretty`, `overflow-wrap: anywhere` (reset to `normal` inside code).
- **Label** (JetBrains Mono 400, 0.75rem, 0.14em tracking): section labels on home and 404 (最近写作, 归档, 最近文章). They are real headings, not eyebrows.
- **Date** (JetBrains Mono 400, tabular numerals, untracked): 0.75rem in lists, 0.875rem in the article header.
- **Code** (JetBrains Mono 400, 0.875rem, 1.6): ligatures off (`font-variant-ligatures: none`), so `->` stays two glyphs.
- **Caption** (Outfit 400, 0.75rem, Muted Ink): figure captions below images.

### Webfonts
Exactly six weights load: Outfit 400 and 600, IBM Plex Serif 400, 600 and 700, JetBrains Mono 400. JetBrains Mono ships as two unicode-range subset files (latin and latin-ext), so the build carries seven `.woff2` files for those six weights. Sans and mono declarations use 400 (600 for sans headings); serif titles use 600; 700 belongs to the serif display `h1`s.

### Named Rules
**The Six Weights Rule.** Never declare a weight that is not loaded (no 500 or 550). Load the weight before you use it.

**The One Date Rule.** Every visible date reads `YYYY/MM/DD`. The only exception is the archive, where rows show `MM/DD` under their pinned year. Machine formats (ISO `datetime`, RSS) are separate.

## Layout

- **Site column:** `min(100%, 980px)` (`--media-width`) with 1.25rem side padding. It holds the header (logo; 归档 and the theme toggle on the right), the page, and the footer: `© 2016–YYYY · 全部归档 · RSS 订阅 · 使用 Astro 构建`. On articles the footer drops 全部归档 · RSS 订阅, because the article end already ends on those two links.
- **Reading column:** 700px (`--content-width`), centred. Prose, figures and the article end sequence stay inside it.
- **Home:** the recent-posts list and the archive entry are capped at 38rem, so a title and its date read in one glance.
- **Article:** at ≥1180px the TOC sits fixed in the right margin (180px wide, 2rem from the column). In the DOM it comes right after the article header, so keyboard order matches reading order. Below 1180px a bottom-right pill opens a drawer whose close button is also at the bottom right, within thumb reach.
- **Article end:** end mark `· · ·` → series link (同系列下一篇, or 同系列上一篇 for the last part) → date-ordered previous/next → compact bio → `全部归档 · RSS 订阅`.
- **Breakpoints:** 640px (mobile type scale), 768px (body size; ASCII shoreline on or off), 1180px (fixed TOC).
- **Rhythm:** paragraphs 1.85rem apart; an `h2` gets 3.5rem above and 1.25rem below, so there is always more space above a heading than below it; list rows sit 1.1rem apart (1.6rem featured, 0.8rem archive). The lists have no rules or cards, only space between rows.
- **Targets:** every control and list link is at least 2.75rem (44px) tall.

## Elevation & Depth

The wall is flat at rest. Depth means lift: when you hover or focus something, it rises toward a sun at the upper right and casts a soft, offset shadow down and to the left. Floating controls (pills pinned to the wall) carry that shadow permanently.

### Shadow Vocabulary
- **Lift** (`--lift-shadow`: light `-2px 5px 16px rgb(64 52 28 / 0.14)`, dark `-2px 5px 16px rgb(0 0 0 / 0.4)`): the resting shadow of floating paper-pill controls.
- **Text lift** (`--lift-shadow-text`: light `-1px 3px 10px rgb(64 52 28 / 0.2)`, dark `-1px 3px 10px rgb(0 0 0 / 0.45)`): on hover and focus of post titles and archive years, paired with `translateY(-2px)`. Pressing returns the element to rest.

### Named Rules
**The Upper-Right Sun Rule.** Every shadow falls down and to the left, with a real offset and a soft blur. No zero-offset glows, no hard block shadows.

**The One Elevation Rule.** An element gets either a shadow or a hairline, never both.

## Shapes

Gently rounded and small. Inline code uses 3px; images and Live Photo frames 4px; code blocks, the KaTeX display surface and figure overlays 6px. Controls are full pills (999px). There are no cards and no outlined boxes; tables use hairline rules, and lists use nothing but space.

## Components

### Quiet control (TOC trigger, back to top, drawer close)
A paper pill pinned to the wall.
- **Shape:** full pill (999px), at least 2.75rem square.
- **Rest:** Control Paper surface, Muted Ink icon or label, Lift shadow.
- **Hover / Focus:** icon turns Sunlight Amber and the pill rises 2px. **Pressed:** back to rest position.
- **Hidden state:** a control that is not shown (back to top near the top of the page) is also `visibility: hidden`, so the keyboard cannot reach it.

### Theme toggle
A transparent 2.75rem pill in the header with 16×16 pixel icons (crisp-edged, in the same dither language as the scene).
- **States:** 浅色 / 深色 / 跟随系统, cycling light → dark → system. The current state is in `data-theme-mode`; the accessible name reads `主题：{当前}，点按切换到{下一个}`. A cycle is not a toggle, so there is no `aria-pressed`.
- **Hover:** Sunlight Amber, rises 1px.

### Prose link
Quiet but unmistakable.
- **Rest:** Sunlight Amber text with a 1px underline, offset 0.25em, in amber at 45% (`color-mix(in oklab, var(--sun) 45%, transparent)`).
- **Hover / Focus-visible:** the underline goes to full amber; the text deepens to Deep Amber.
- **External:** a small raised `↗` follows links that leave the site.

### Code block and copy button
- **Block:** Code Paper surface, 6px radius, 1rem padding, Code type, Shiki colours from the code palette. Long lines scroll horizontally (`white-space: pre`, `text-align: start`) with a thin themed scrollbar; they never wrap or break mid-word. On touch devices the top padding grows to 3.5rem so the resting copy button never covers the first line.
- **Copy button:** a quiet-control pill in the block's top-right corner. It is visible on block hover, when it has keyboard focus, when anything in the block has focus, and always on touch devices (`hover: none`). It confirms with 已复制, or shows 复制失败 in Muted Ink for 1.5s if the clipboard refuses.

### Media figure, caption and lightbox
- **Figure:** images keep their 4px radius inside the reading column.
- **Caption:** sits below the image, start-aligned, Caption type in Muted Ink, wrapping freely. It is never overlaid, ellipsised or backed. It repeats the alt text, so it is `aria-hidden`. It is omitted when the alt is empty, a placeholder (pic, 截图, 图片…), a filename, or a bare ASCII token.
- **Lightbox:** every non-Live-Photo figure image sits in a `<button class="media-zoom" aria-label="查看大图">`, so it opens from the keyboard too. The overlay is `inert` with a focus trap, Esc closes it, and focus returns to the trigger.
- **Live Photo:** plays on hover; under reduced motion it plays on tap and updates its spoken label.

### Lists and years
Post titles use the Title type in Ink, and their dates the Date type in Muted Ink, with space but no rules between rows. On hover or focus the title lifts with Text lift. Archive years that are links take Sunlight Amber; years that are not links are Muted Ink.

### Bio
The avatar, the name, the one-line site description (写 Android、技术，也写生活。), then text links 主页 · GitHub · X in Muted Ink that turn amber on hover, each with a 44px target. On articles it is compact: a 42px avatar, lazy-loaded.

### ASCII shoreline (signature ornament)
A shoreline set in stippled ASCII on one canvas, fixed behind the site column (`#dither-scene` holding `#dither-ascii`, z-index 1, with `.site-wrap` at z-index 2): many clouds drifting across the sky, a palm swaying over a sea whose swash runs up the beach, and at night stars and a moon on wide screens. Two still 1-bit dither frames are the whole source — `/dither/cloud.webp` (28KB) and `/dither/tree.webp` (11KB); every movement is made in code.
- **How it is set:** dots are box-filtered into a 2×4 grid of sub-cells per character cell, nudged by a 4×4 Bayer order so an even grey breaks into alternating marks, quantised to four levels, and matched to the nearest glyph through a 65,536-entry table measured from the real glyphs at the device's pixel ratio. The glyphs are dot-like only — `. , ' \` : ; " * o %` — so tone comes from how many dots sit where. JetBrains Mono at 6px on 7.2px rows, in three ink levels by local density.
- **Clouds:** cut from the cloud frame — the whole cloud, then its tower, the flat lump on the right, the body on the left, the low body and the wisps — scaled, sometimes flipped, and feathered with a noisy elliptical edge where a piece was cut from the whole, so every cloud keeps the original's dither texture. About one cloud per 130px of width (6–14) rides a loop wider than the screen, drifting left to right; the whole cloud starts where the old cloud sat (top left). Each piece gets a random depth: nearer ones are larger, higher and faster (up to 12px/s), farther ones smaller, flatter, lower and slower (3px/s). Each cloud crossfades between two keyframes (the second nudged and 3% larger) over 24–42s, so it billows as it drifts, and slides by fractions of a sub-cell so it glides rather than steps. Overlapping clouds combine as a union. The sky runs from the header line down to the horizon and stays behind the palm: cells the palm inks are left blank for the clouds and stars.
- **Ground:** the palm, sea and beach from the tree frame, set in motion as an 8s loop baked once per layout (96 frames at 12fps): the palm leans from its foot (about 9 frame px at the crown) and its fronds flutter; swells roll along the open sea (2px) and the swash line runs up and down the beach (7px), travelling along the shore, calm around the trunk and the mound at its foot. Where the frame stops short of the left edge (wide screens), a mirrored copy of the open sea carries the beach on to the edge.
- **Margins only:** a horizontal `mask-image` hides it across the protected band, with a 2.5rem feather on each side. The band follows where each page's words actually sit (`data-page-kind` on `#dither-scene`):
  - **Home:** from the 980px column's left edge to 38rem past the text start, plus 1rem. The intro, lists, archive entry and footer all stop there, so the palm and sea come in over the empty right side.
  - **Archive:** the centred 700px column, plus 3rem on the left for the hanging year numerals and 1rem on the right.
  - **404 and other pages:** the full 980px site column, because the recovery list runs edge to edge.
  - **Articles:** the 700px column plus 1rem on the left; on the right, 1rem below 1180px or 15.5rem at ≥1180px, which clears the fixed TOC.
  - Only the band moves. The script always sizes the moon against the 980px column (`--media-width`), so it stays in the outer gutter, clear of 归档 and the theme toggle. Nothing is set above the header line (4.75rem): the tree starts at about 38% of the viewport height and the moon at 5.5rem.
- **The end of the page:** below the footer's last line there are no words left to protect, so a second mask layer opens the whole width there (the script tracks that line as `--ground-top`), and pages with a ground (home, archive, 404) leave room for it: `.site-footer--ground` adds `min(17.6vh, 10.625rem)` under the footer from 768px, the height of the sea and beach. Scrolled to the end, the beach runs unbroken from edge to edge under the footer. The band's part of the ground is only drawn while that line is on screen.
- **Light theme:** `--ink` marks at 0.46 / 0.68 / 0.86 alpha by density, which prints like the old 0.9 multiply dither. Full strength is safe because the mask keeps every mark out of the text band. The tree is `min(62vh, 600px)` tall at bottom right. The scene box is `100vh` tall rather than `inset: 0`, so a mobile toolbar sliding in and out does not force a redraw.
- **Dark theme:** the same marks in `--ink` at 0.2 / 0.32 / 0.46. About 0.6% of the sky's cells hold a star (`.`, `+` or `*`) that twinkles. The moon is a sphere lit from the upper left, with limb darkening and darker seas, set in the same marks in warm moonlight (`oklch(94% 0.03 88)`) with a faint halo out to 1.8 × its radius. It sits in the right margin below the header line: top `clamp(5.5rem, 11vh, 8rem)`, right `clamp(1rem, 2.5vw, 3rem)`, box `clamp(0px, 50vw − 490px − 2.5rem feather − right inset − 1rem, 8.5rem)`, disc radius 0.38 × the box, so the whole moon always sits where the mask is fully open. Below 1280px, or when the box would be under 3rem, there is no moon. It never overlaps the logo or the theme toggle.
- **Surfaces:** below 768px there is no fixed scene (hidden, no frames fetched). Instead, the home page ends on a still shoreline: `.shoreline` under the footer, where the script sets the lazy `/dither/tree.webp` (11KB) in the same stippled ASCII once it loads, cropped like `object-fit: cover` to the palm and sea at bottom right. The image stays underneath as the no-JS fallback: its height puts the 670px frame on whole device pixels (335px at 2x, 223.33px at 3x), with multiply at 0.9 in light and soft-light at 0.78 in dark. Articles render only the sky (drifting clouds, and the stars at night) at any width: no palm, sea or moon, because the TOC owns the right margin.
- **Motion:** the scene repaints at 12fps for as long as the tab is visible: the clouds drift and billow, the ground loop plays, the stars twinkle. Scene time only advances while it plays, so a hidden tab (or a window narrowed below 768px) stops the loop and picks up where it left off. Each still frame is fetched once at low priority and its pixels kept, so a resize sets everything again without touching the network; the ground loop is baked frame by frame between tasks. A repaint costs about 5ms on an Apple-silicon laptop at 1440×900@2x, mostly the canvas setting text. Reduced motion fetches the same two stills and paints one still frame.
- **WCAG 2.2.2 exception:** the author chose continuous motion with no pause control for this ornament. It stays in the margins, is `aria-hidden`, carries no information, holds still under reduced motion and stops in hidden tabs. This is a deliberate decision, not an oversight; it does not extend to anything else on the site.

## Do's and Don'ts

### Do:
- **Do** keep amber for links and for the hover, focus and active states of controls. Tags, labels, dates and non-link years stay Muted Ink.
- **Do** keep text on clean paper: the scene's mask must cover the reading band, the TOC, dates, post navigation and the footer.
- **Do** give each page one entrance moment at most (the home list settling, the article header, the 404 list), animated from an already-visible base state. Content is never hidden waiting for an animation that may not run.
- **Do** keep every other automatic motion to a single pass under 5 seconds, then still; the shoreline's continuous drift is the one sanctioned exception. Reduced motion always gets the still frame.
- **Do** write dates as `YYYY/MM/DD` in the mono with tabular numerals; use `MM/DD` only under a pinned archive year.
- **Do** use short, plain Chinese labels: 归档, 全部归档, RSS 订阅, 同系列下一篇, 同系列上一篇, 查看大图, 已复制, 复制失败, 返回首页, 目录, 跳转到内容.
- **Do** write alt text that also works as the visible caption: a short Chinese description of what the image shows, or an empty alt for pure decoration.
- **Do** keep targets at 44px, overlays `inert` with a focus trap, and the skip link working.

### Don't:
- **Don't** put an eyebrow or kicker above a heading (no 文章, no Archive, no 页面未找到). The heading carries itself.
- **Don't** add any other looping or pause-less motion longer than 5 seconds, or let the shoreline fetch a still twice, keep a decoded bitmap once its pixels are read, or go back to a frame sequence for motion the code can make.
- **Don't** add decoration layers. The paper grain is the paper's tooth, not a layer to build on; the shoreline is the only ornament, and it stays in the margins.
- **Don't** justify text, and don't let prose wrapping rules reach code (no justification or mid-word breaks inside `pre`).
- **Don't** use colour as the only link cue. Links keep their quiet underline.
- **Don't** declare font weights that are not loaded, or use the deleted tokens (`--avatar-*`, `--support*`, `--divider-*`, `--accent-soft`).
- **Don't** use a filename or a placeholder (pic, 截图) as alt text or a caption.
- **Don't** hard-code theme colours outside the tokens (the critical head in `Layout.astro` is the one exception).
