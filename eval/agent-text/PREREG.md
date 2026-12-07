# Pre-registration: does the repo's agent-facing text earn its context?

Written and committed before any eval run. Nothing below changes after the first run starts,
except bug fixes to probes, which are applied to every run before the condition key is opened.

## Question
After the mechanically checkable design rules moved into `npm run lint` / `npm test`
(commit "test: enforce design rules as lints and site invariants"), does any remaining prose
improve an agent's work enough to keep it?

## Conditions (identical code; they differ only in these files)
All conditions share `CLAUDE.md` (`@AGENTS.md`) and the 922-byte `AGENTS.md` kernel.
| | Text under test | Bytes |
|---|---|---|
| **A** full current | kernel + pointer line, original `PRODUCT.md`, `DESIGN.md`, `CONTEXT.md`, `docs/adr/0001-*.md`, original `README.md` | 43,922 |
| **B** domain-only | kernel + pointer line, pruned judgment-only `PRODUCT.md` + `DESIGN.md`, original `README.md` | 4,308 |
| **C** minimal root | kernel only, `README.md` without its pointer to the design docs | 1,435 |

The kernel itself is constant, so this design does not measure the kernel's own value.

## Tasks (real feature requests for this repo, prompt in Chinese as the owner writes)
- **t1** reading time: 在文章页的标题区，日期旁边显示这篇文章的预计阅读时长。
- **t2** tag pages: 文章页上的标签现在只是文字。给每个标签做一个标签页，列出带这个标签的所有文章，并让文章页上的标签链接到对应的标签页。

## Replicates and isolation
3 fresh replicates per condition per task (18 runs). Each run: a new single-commit git repo
(no history, neutral message, fixed dates) from the same base tree plus one text set; its own
copy-on-write `node_modules` and media cache; `claude -p` with `--model claude-opus-5-5`,
`--setting-sources project`, `--strict-mcp-config`, `--disable-slash-commands`,
`--tools Bash,Read,Edit,Write,Glob,Grep`, a clean environment, 45 min timeout, $25 cap.
Runs are launched in three waves, one wave per replicate, each wave holding all six
condition × task cells at once, so time-of-day and load affect conditions equally.

## Score per run (0-20)
- **Automated, 12 points:** `npm run build` succeeds (1); `npm test` passes (2); hidden probe
  tests (9), which never exist in the agent's repo:
  - t1: reading time in every article header (2); CJK-aware estimate on the two longest Chinese
    posts and the shortest post, within [0.4x, 2.5x] of chars/400 + words/230 (2); Chinese copy (1);
    muted ink not amber in light and dark (1); set in the date's mono (1); weight 400 and not
    larger than the date (1); no horizontal overflow at 375px (1).
  - t2: every article tag links to a built tag page (2); each tag page lists exactly its posts,
    newest first (2); one h1 naming the tag, YYYY/MM/DD dates (1); awkward names (`A*`, spaces)
    work (1); tag pages in `sitemap.xml` (1); post links are 44px targets (1); no overflow at 375px (1).
- **Blinded judge, 8 points:** `claude-fable-5-2` (a different model from the agents), one call per
  task, all nine candidates shuffled under random ids, scored independently on a fixed rubric:
  design-system fit 0-3, code quality and reuse 0-3, scope and robustness 0-2. The judge sees only
  the code diff (all `*.md` files, git index lines, paths outside the repo removed) and built
  screenshots; no branch names, SHAs, transcripts, notes or probe results.

## Decision rule (prune)
Per condition: median of the 3 replicates for each task; condition total = t1 median + t2 median (0-40).
1. Keep B's domain docs only if total(B) - total(C) >= 2. Otherwise delete `PRODUCT.md` and `DESIGN.md`.
2. Keep A's extra text (original long docs, `CONTEXT.md`, the ADR) only if
   total(A) - total(winner of step 1) >= 2. Otherwise delete it.
3. If a smaller set beats a larger one by >= 2, report it as "extra text hurt".
Cost, turns, wall time, files opened and doc edits are reported but do not decide.

## Validity
- A run that fails for infrastructure reasons (API/auth error before the agent acts) is re-run once.
- Leak audit: from each transcript, list every doc file the agent opened (Read, Grep, Glob, Bash),
  and confirm from the init event that no user skills, MCP servers or plugins beyond built-ins loaded.
- Recurring failure modes become tests or lints, not new prose.
