# engine.pages

## What it is for
Shows an opened book of any format in columns, page by page. Of the dress it uses only `columns.count`: the gap comes with W1-43,
the rest with W1-36, places with W1-23. **The way of a chapter:** `open-pages.ts` asks `near-chapters.ts` for it, `prepare-chapter.ts`
cleans it, cuts it into **pieces** and fits its styles, `page-turner.ts` shows a piece, `near-pictures.ts` draws what is near.

**Three walls** stand between a book and the reader ([ADR 002](../../../../docs/adr/002-how-a-page-of-a-book-is-shown.md)):

| Wall | Where |
|---|---|
| the cleaning: what is not on our lists goes | `cleaning/clean-chapter.ts`, by the lists beside it: `allowed-*.ts`, `page-limits.ts` |
| the locked frame: it may run no script | the copied paginator, change `no-scripts-in-frame` |
| the policy: nothing but our own files, and pictures from memory | `app/build/security-policy.ts` |

**Speed**, worst of six tries, in brackets slowed four times (`E2E_SLOWED=4 pnpm e2e speed`): Chromium 158, cloud computer, 4 cores,
load 5 to 12, 2026-12-24. 100 turns in the longest chapter: longest frame 30 ms, 60 a second (94, 58). 50 taps, 20 ms apart: longest
pause 32 ms (86). A new chapter, by turn or jump: the longest 36, 115 ms (207, 308), with 419 pictures 94, 114 (542, 522).

## Its door
`@app/engines/pages`: `enginePages`, the manifest; `pageRenderer`, whose `open` loads the engine; `PagesSoFar`, what that gives so far.

## Hears and sends
Nothing. A tap, also on a link, is told through `onTap`; a key goes on from the host; a selection is heard in the frame, not told yet.

## Data it owns
None. The addresses of the pictures (`blob:`) are given back when their piece closes.

## Switches
None: without it no book can be read.

## How to extend it
- **An element, attribute or function of a style:** `cleaning/allowed-*.ts`; none may run or fetch. **A trick:** a line in `cleaning.spec.ts`.
  **Pages that never end:** a rule in `cleaning/page-limits.ts`, a chapter in `endless.spec.ts`.
- **Another input:** a listener in `pass-on-input.ts`, a field in `PagesOptions`; what answers a tap itself: `ANSWERS_ITSELF` there.
- **Where a chapter is cut:** `find-borders.ts`; how: `cut-chapter.ts`. **A style that fits no page:** `page-styles.ts`; a box that no
  style holds: `fit-boxes.ts`; a table that a browser does not divide: `divide-tables.ts`. **A kept place (W1-23):** `arrange` in `page-turner.ts`. **Another way to lay out:** [the recipe](../../../../docs/EXTENDING.md#a-way-to-lay-out-pages).

## How to remove it
Only together with `feature.reader`. To replace it, let the new renderer pass `RENDERER_KIT` first.
