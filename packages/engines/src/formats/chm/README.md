# engine.chm

## What it is for
Opens CHM, the help files of Windows from 1997 on, in which many books were given on. A CHM is pages of HTML in an archive of its own, nearly
always packed with LZX. This engine makes an `Archive` of it, as a ZIP is one; from there on it is read like every book of HTML files, in
`engine.books`.

**The order of the chapters:** the first page, the pages of the contents, and then those that no line of the contents names, because links
lead to them. **The letters:** most pages name no encoding, so the language that the file names tells it, and else the letters themselves.

## Its door
`@app/engines/chm`: `engineChm`, the manifest. The registry finds the engine by the content of a file and gets a `BookOpener`, which
keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`, and then with `open-chm.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the numbers of the chapters are in the records of every reader: whoever orders the pages in another way moves the places in their
books.

## Switches
Free. Switch: release. When it is off, the reader notices: CHM files do not open. The shelf stays and says why.

## How to extend it
- **Something that the file says of itself:** its number in `describe-chm.ts`.
- **The packing:** `lzx/unpack-lzx.ts`. Each run stands for itself, so a page out of the middle needs only its own (`open-packed-part.ts`).
- **Not read:** scripts, the index of words, and contents that are only in the tables of Windows (`#TOCIDX`).

## How to remove it
Delete this folder, its door `./chm` in `packages/engines/package.json`, its two lines in `app/src/modules.ts` and its line in
`app/build/name-chunks.ts`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
