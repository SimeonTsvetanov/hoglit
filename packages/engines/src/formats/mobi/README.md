# engine.mobi

## What it is for
Opens the books of the Kindle that have no lock: MOBI (also PRC and AZW) and AZW3. A file can hold both, and then the new one is read.
Everything that the formats share comes from `engine.books`.

**A file is a small database:** its first record describes the book, the next ones are the text in packed pieces of 4 KB, and behind
them stand lists and pictures (`records.ts`, `read-header.ts`, `read-text.ts`, `read-index.ts`).
**There are two kinds of text:** `old-text.ts` reads one long page of old HTML, cut where a page has to end, with links that count
bytes; `new-text.ts` puts the files of an EPUB together again, which Amazon has taken apart. Both give an `OpenText`.

## Its door
`@app/engines/mobi`: `engineMobi`, the manifest. The registry finds the engine by the content of a file and gets a `BookOpener`,
which keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the numbers of the chapters, which `cut-old-text.ts` gives, are in the records of every reader: whoever cuts in another
way moves the places in their books.

## Switches
Free. Switch: release. When it is off, the reader notices: MOBI and AZW3 files do not open. The shelf stays and says why.

## How to extend it
- **Another detail of the book:** its number in `DETAIL`, and `describe-mobi.ts`.
- **Something that old books write in their own way:** `translateElement` in `old-text.ts`, and a test.
- **A book that is read wrong:** make it small with `makeMobi` (`@app/samples`) and test it.
- **What it does not read:** books with a lock, and KFX, which has no open description.

## How to remove it
Delete this folder, its door `./mobi` in `packages/engines/package.json`, its two lines in `app/src/modules.ts` and its line in
`app/build/name-chunks.ts`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
