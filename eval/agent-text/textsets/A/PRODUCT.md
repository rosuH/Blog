# Product

## Register

brand

## Users

Technical and intellectually curious readers — mostly developers, designers, and self-directed learners. They read on laptops during focused sessions and on phones during commutes. They value depth, clarity, and craft. Many read in both Chinese and English contexts.

## Product Purpose

A personal blog for publishing long-form technical writing, reflections, and life notes. Success means readers finish articles, trust the author's voice, and return for new posts. The design itself is part of the product — it signals care and establishes credibility before a word is read.

## Brand Personality

Scholarly, restrained, deliberate. Quiet confidence over self-promotion. The one sanctioned ornament is a shoreline set in stippled ASCII, drawn from 1-bit dither frames, living in the page margins — drifting clouds, a palm and the sea, with stars and a moon at night — never under the words. The visual system is pinned in `DESIGN.md`. The site is not a magazine, not a startup landing page, not a generic Medium blog.

## Design Language

- **The shoreline stays in the margins** — the ASCII scene is the only decoration, and it is restrained:
  - **Margins only:** a horizontal mask keeps every mark, star and the moon out of the band that holds the words (body text, TOC, dates, post navigation, footer). The band follows each page's real text, so on the home page the palm and sea come in over the empty right side. Below the footer's last line there are no words left, so the band opens there: at the end of the page the beach runs unbroken from edge to edge.
  - **Stippled, not stroked:** the marks are dot-like characters only (`. , ' \` : ; " * o %`), matched to where the dither's dots fall, so tone comes from how many dots sit where.
  - **Light mode:** ink marks at full strength (three levels by density, up to 0.86), printing like the old multiply dither. The mask, not faintness, is what keeps the words clean.
  - **Dark mode:** the same marks in a dim moonlit grey, with a few twinkling stars. On home, archive and 404 at 1280px and wider, a moon set in the same marks, with a faint halo, sits in the right margin, clear of the logo and header text.
  - **Motion:** many clouds, cut from the original dither cloud, drift across the sky at their own depths and billow slowly; the palm sways, swells roll and the swash runs up the beach. It runs continuously at 12fps while the tab is visible and stops when it is hidden. There is no pause control: the author chose continuous motion for this margin-only ornament over WCAG 2.2.2's five-second limit. Reduced motion gets one still frame.
  - **Surfaces:** below 768px there is no fixed scene; the home page ends on a still ASCII shoreline strip under the footer instead. Article pages show only the sky (drifting clouds, and stars at night): no palm, sea or moon, because the TOC owns the right margin.
  - **Texture:** paper grain is part of the paper surface and the only other texture, not a second decoration layer. No yellow light blobs, no second foliage layer.
- **Everything else is pinned in `DESIGN.md`** — color, type, borders, interaction physics: change them there first, then in code.
- **Anti-slop** — no classical pastiche (seals, vertical scroll kitsch), no Medium cards, no neon crypto glow.

## Anti-references

- Generic Medium-style blogs with giant hero images and thin content
- SaaS landing pages with feature grids, social proof carousels, and aggressive CTAs
- Overly decorative "creative portfolio" sites with heavy scroll animations
- Dark-glow crypto / developer aesthetics (neon accents on pure black)
- Identical card grids with icon + heading + text patterns

## Design Principles

1. **Content first** — typography and spacing serve the text, never compete with it
2. **Restraint over novelty** — avoid trends that will date quickly; favor quiet craftsmanship
3. **Respect the reader's attention** — minimize distractions, maximize readability and focus
4. **Quality should be felt, not announced** — no badges, no trust signals, no "look how designed this is"
5. **Dark mode as a courtesy, not a feature** — both themes should feel native and unobtrusive

## Accessibility & Inclusion

- WCAG 2.1 AA target
- Respect `prefers-reduced-motion` throughout
- Support browser/user font-size preferences (no fixed px root)
- Sufficient contrast in both light and dark modes
