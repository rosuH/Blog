# Design: "The Sunlit Wall"

Tokens, sizes and the mechanical rules (colours from tokens, loaded weights, shadow direction, contrast, motion limits, date format, Chinese labels, alt text) live in `src/styles/global.css` and are enforced by `npm run lint` / `npm test`. This file holds only the judgment calls.

- **The metaphor.** A warm paper wall in afternoon sun. Ink in near-monochrome; the only colour is the amber of the light. The sun stands at the upper right, so what the reader touches lifts toward it. Dark mode is the same wall at night, lit by a moon.
- **One sun.** Amber means "you can act on this". If a thing is not a link or a control's hover/focus/active state, it is ink or muted ink, even when it would look nicer in amber.
- **Flat at rest.** Depth means lift on hover/focus; only floating pills carry a resting shadow. No cards, no outlined boxes; lists are separated by space alone.
- **Type roles.** Serif for anything you'd find in a table of contents (titles, years); sans for reading; mono only for data (dates, labels, code). Section labels are real headings, never eyebrows above one.
- **The reading column is clean paper.** No ornament, motion or texture beyond the paper grain inside it. The ASCII shoreline is the one ornament, confined to the margins by its mask; a new page picks the band that protects where its words actually sit.
- **Motion.** At most one entrance moment per page, animated from an already-visible state; content never waits on an animation.
- **Tools are few.** Every control is a paper pill or a plain text link, keyboard-reachable, with a 44px target. Reach for the existing ones before inventing a new kind.
