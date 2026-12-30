# engine.fixed

## What it is for
Shows books whose pages are pictures and look the same on every screen: comics and PDF. A page stands whole in the window or is
as wide as it, two stand side by side in a wide one, and fingers make them larger. What a page looks like the engine of its format
knows: it draws one after another (`FixedPages` of `core.contracts`).

## Its door
`@app/engines/fixed`, which is `index.ts`.
- `fixedRenderer`: the `PageRenderer` for every publication with `fixedPages`. The reader chooses it in `open-for-reading.ts`.
- `engineFixed`: the manifest.

`@app/engines/fixed/picture`, which is `open-picture.ts`: `openPicture` shows one picture in an element, whole at first, moved by the same hands
as a comic, and gives a `ShownPicture`; `picture-sheet.ts` draws it once, and then it is only moved. It needs no renderer and no book.

To read the code, begin with `open-fixed.ts`: `way.ts` knows which pages come next, `stage.ts` shows and moves them, `hands.ts` and
`follow-fingers.ts` hear the reader. `spreads.ts` and `zoom.ts` only calculate. All pages below each other, to be scrolled: `roll/open-fixed-roll.ts`.

## Hears and sends
Nothing.

## Data it owns
None. A place is the number of a page, as `chapter` of a `Locator`.

## Switches
None: without it a comic would be on the shelf and could not be read.

## How to extend it
- **Another format with fixed pages:** its engine gives `fixedPages`, and its kind a word in `fixed-formats.ts` of `core.library`.
- **Another way to lay pages out:** a value of `fit` in `PageDress`, and `restingView` in `zoom.ts`.
- **Something else that hands do:** `hands.ts`, or `follow-fingers.ts` when a finger moves. A tap at the edge may never wait.
- **What it does not do:** a picture that goes over two pages is not known as one, so in a wide window it stands in one half.

## How to remove it
Delete this folder, its door `./fixed` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, and what names it in
`app/src/features/reader` and `app/vite.config.ts`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
