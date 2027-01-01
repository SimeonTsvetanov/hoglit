# engine.djvu

## What it is for
Opens DjVu, the format of scanned books. A page is a picture in layers: sharp letters (`letters/`, JB2), soft paper and photos (`waves/`,
IW44), and the colours of the letters. Behind it lies the text, when somebody had the page read by a program. Each page is a chapter, as in
a PDF. Written from the published description of the format; no code of another program is in it.

## Its door
`@app/engines/djvu`: `engineDjvu`, the manifest. The registry finds the engine by the content of a file and gets a `BookOpener`, which
keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`, and then:
- `document/`: the parts of the file, its pages and its contents. `text/`: the text behind a page, its title and its authors.
- `worker/follow-order.ts`: a page is read (`page/read-page.ts`), drawn (`page/draw-page.ts`) and written as a PNG.
- `coder/`: the one packing under all others, which packs answers with yes and no.

## Hears and sends
Nothing.

## Data it owns
None. But the paragraphs of a page are counted in the records of every reader: whoever joins lines in another way moves their places.

## Switches
Free. Switch: release. When it is off, the reader notices: DjVu files do not open. The shelf stays and says why.

## How to extend it
- **Something that the file says of itself:** `text/read-info.ts`.
- **Another layer:** its name leaves `NOT_READ` in `page/read-page.ts`, which refuses JPEG, JPEG 2000 and fax.
- **Not read:** links on a page, and books whose pages lie in files of their own.
- Every limit for broken and hostile files stands in `limits.ts`.

## How to remove it
Delete this folder, its door `./djvu` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, its line in
`app/build/name-chunks.ts` and its kind in `packages/core/src/library/fixed-formats.ts`. What else goes: `docs/STACK.md`, "The removal test".
