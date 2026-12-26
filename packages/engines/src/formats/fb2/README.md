# engine.fb2

## What it is for
Opens FB2 and FB2.ZIP: what a book says about itself, its sections as chapters, its poems, quotations and tables, its notes and
its pictures. Everything that the formats share comes from `engine.books`.

**It translates:** FB2 has its own names (`poem`, `v`, `cite`), and a page has HTML. `translate-fb2.ts` says what becomes of each.
**It reads the pictures one by one:** they stand as letters at the end of the file, often nine tenths of it. The text is read
at the start, up to the first of them, and a picture when a page shows it.

## Its door
`@app/engines/fb2`: `engineFb2`, the manifest. The registry finds the engine by the content of a file and gets a `BookOpener`,
which keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the numbers of the chapters, which `cut-chapters.ts` gives, are in the records of every reader: whoever cuts in another
way moves the places in their books.

## Switches
Free. Switch: release. When it is off, the reader notices: FB2 files do not open. The shelf stays and says why.

## How to extend it
- **An element of FB2:** a line in `translate-fb2.ts`, its look in `fb2-styles.ts`, a test.
- **Another detail of the book:** `describe-fb2.ts`.
- **A book that is read wrong:** make it small with `makeFb2` (`@app/samples`) and test it.
- **Another format** is an engine of its own: `docs/EXTENDING.md`, "A book format".

## How to remove it
Delete this folder, its door `./fb2` in `packages/engines/package.json`, its two lines in `app/src/modules.ts` and its line in
`app/build/name-chunks.ts`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
