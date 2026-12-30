# engine.pages

## What it is for
Shows an opened book of any format in columns, page by page, or as one roll that is scrolled down: `roll/`, begin with `open-roll.ts`; `by-flow.ts` goes from one to the other.
**Margins and two columns:** `page-margins.ts`. **Movement:** `page-slide.ts`, after the turn; `follow-finger.ts`, a swipe. **Which font a text
has:** `fit-families.ts`, the whole rule. **The language of a page:** `prepare-chapter.ts`; also the browser's own hyphens go by it. **Colours of a book:** `page-inks.ts`; a ground always goes, an ink under 4.5:1 on this paper becomes ours. **The way of a chapter:** `moves.ts` leads from piece to piece; `book-places.ts` finds the piece and the letter of a `Locator`;
`near-chapters.ts` has the chapter, `prepare-chapter.ts` cleans it, cuts it into **pieces** and fits its styles; `page-turner.ts` shows a piece,
`near-pictures.ts` draws what is near, `picture-glasses.ts` lays a small glass on each picture that can be looked at closely (`glass` of `PagesOptions`); a tap on the picture does the same. **The place** is a letter, moved only by a turn or a jump: the beginning of the sentence in which the page
begins, or the first letter of the page when that sentence began over 700 characters before or fills the page before. `choose-place.ts` chooses it,
`kept-place.ts` keeps it, `page-break.ts` sets the break before it.
**Three walls** ([ADR 002](../../../../docs/adr/002-how-a-page-of-a-book-is-shown.md)):
- the cleaning, `cleaning/clean-chapter.ts`: what is not on the lists beside it goes (`allowed-*.ts`, `page-limits.ts`);
- the locked frame, which may run no script: the copied paginator, change `no-scripts-in-frame`;
- the policy, `app/build/security-policy.ts`: nothing but our own files, and pictures from memory.

**Speed**, worst of six tries (slowed four times, `E2E_SLOWED=4 pnpm e2e speed`), Chromium 158, cloud computer, 2026-12-24. 100 turns: longest frame
30 ms (94); 50 fast taps: longest pause 32 (86); a new chapter, by turn, jump: 36, 115 (207, 308), with 419 pictures 94, 114 (542, 522).

## Its door
`@app/engines/pages`: `enginePages`, the manifest; `pageRenderer`, whose `open` loads the engine. `@app/engines/pages/renderers`, for another renderer: `readChapterText`, `slideFrom`, `beginSwipe`, `Swipe`, `STILL_A_TAP`; for one with a roll: `openByFlow`, `createQueue`, `createRollScroller`, `RollScroller`, `widestOnRoll`.

## Hears and sends
Nothing. A tap is told through `onTap`, one on a link into the book through `onLink` (`tapped-link.ts`: also beside the small mark of a note); a swipe through `onSwipe`; a key, to be heard on the window, goes on to our page; what is selected through `onSelect`, and a tap on a mark through `onMark`.
**In Safari** the locked frame is deaf: `veil.ts` lies over it, and `follow-focus.ts` stands in for `focusin`. What the mouse selects there, `select-through-veil.ts` works out from the point. **A finger** selects the same way in every browser: `held-words.ts`, with the handles of `selection-handles.ts`; the browser selects nothing then.

## Data it owns
None. The addresses of the pictures (`blob:`) are given back when their piece closes.

## Switches
None: without it no book can be read.

## How to extend it
- **An element, attribute or function of a style:** `cleaning/allowed-*.ts`; none may run or fetch. **A trick:** `cleaning.spec.ts`. **Endless pages:** a rule in `cleaning/page-limits.ts`, a chapter in `endless.spec.ts`.
- **Another input:** a field in `PagesOptions`; in `pass-on-input.ts` a function like `answerTap`, called in `listenInFrame` and `listenOnVeil`; a
  test in the loop of `input.spec.ts`. **What answers a tap or key by itself** (Tab stops there): `ANSWERS_ITSELF`; what counts as the mark of a note: `tapped-link.ts`.
- **Where a chapter is cut:** `find-borders.ts`. **What fits no page:** a style, `page-styles.ts`; a box, `fit-boxes.ts`; a long word of a title, `fit-headings.ts`; sizes in px, `fit-letters.ts`; a table, `divide-tables.ts`.
  **The place:** `choose-place.ts`; how a page begins with it: `Way` in `kept-place.ts`. **Paragraphs:** `paragraphs.ts`. **Another way to lay out:** [the recipe](../../../../docs/EXTENDING.md#a-way-to-lay-out-pages).

## How to remove it
Only together with `feature.reader`. To replace it, let the new renderer pass `RENDERER_KIT` first.
