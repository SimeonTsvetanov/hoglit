# engine.pages

## What it is for
Shows a chapter of an opened book in an element of the page, whatever its format. Today: one chapter from its beginning,
locked in, with its pictures. Turning pages comes with W1-19, places and the dress with W1-23 and W1-36.

**Three walls** stand between a book and the reader ([ADR 002](../../../../docs/adr/002-how-a-page-of-a-book-is-shown.md)):

| Wall | Where |
|---|---|
| the cleaning: what is not on our lists goes | `clean-chapter.ts`, by the lists in `allowed-*.ts` and `page-limits.ts` |
| the locked frame: it may run no script | the copied paginator, change `no-scripts-in-frame` |
| the policy: nothing but our own files, and pictures from memory | `app/build/security-policy.ts` |

## Its door
`@app/engines/pages`, which is `index.ts`: `enginePages`, the manifest; `pageRenderer`, whose `open` loads the engine with the
first book and shows the chapter; `PagesSoFar`, what `open` gives until all of `OpenPages` is built.

## Hears and sends
Nothing. A tap is told through `onTap`, a key goes on from the host. A link has no address, so a tap on it is a tap. A
selection can be heard in the frame, but is not told yet.

## Data it owns
None. The addresses of the pictures (`blob:`) are given back when the chapter closes.

## Switches
None: without it no book can be read.

## How to extend it
- **An element or attribute** that books need: its name in `allowed-markup.ts`; a function of a style in `allowed-styles.ts`. It
  may run nothing and fetch nothing. **A trick:** a line in `cleaning.spec.ts` of `tests/e2e/pages/book-pages`.
- **A style whose pages never end:** a rule in `page-limits.ts`, and the smallest chapter that shows it in `endless.spec.ts`.
- **Another input** (a selection, a link): a listener in `pass-on-input.ts`, and a field beside `onTap` in `PagesOptions`.
  What answers a tap by itself, such as `<summary>`: `ANSWERS_ITSELF` there.
- **More chapters, pieces, near pictures (W1-19):** `open-chapter.ts` hands the paginator one section and draws all pictures.
  The rules for `vw`, `vh` and page breaks in the styles of a book are not there yet either.
- **Another way to lay out pages** is a module of its own: [the recipe](../../../../docs/EXTENDING.md#a-way-to-lay-out-pages).

## How to remove it
Only together with `feature.reader`. To replace it, let the new renderer pass `RENDERER_KIT` first.
