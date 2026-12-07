# Blog.kt

Astro 7 static blog. Posts live in `content/posts/<date-slug>/index.md`; `main` deploys to GitHub Pages.

- `npm run lint`: design lints, seconds, no build. `npm test`: lint, build, and every check; CI runs the same.
- Rules that can be checked are checked there. When a check fails, fix the code it names; don't loosen the check.

What the checks can't judge:
- Restraint. Content comes first. Add no decoration, cards, badges or new motion: the margin ASCII shoreline is the only ornament.
- Amber (`--sun`) means "you can act on this": links and the hover/focus state of controls. Text you can't act on (tags, dates, labels) stays muted ink.
- Reuse before adding: `PostList`, `ArchiveYearPill`, the quiet-control pill, and the tokens in `src/styles/global.css`.
- Copy is short, plain Chinese (归档, 全部归档, 查看大图). Alt text is a short Chinese description, because it doubles as the caption.

More context: `PRODUCT.md` (who it is for), `DESIGN.md` (the design system), `CONTEXT.md` (glossary), `docs/adr/` (decisions).
