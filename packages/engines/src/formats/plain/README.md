# engine.plain

## What it is for
Opens the texts that are no book by their format: TXT, Markdown, HTML, MHTML (a web page saved in one file) and SFB,
the format of a Bulgarian library; the texts also in a ZIP. It finds the encoding, the paragraphs and the chapters, which most of them name nowhere.

**One way for four kinds:** each reader (`read-lines.ts`, `read-markdown.ts`, `read-page.ts`, `read-sfb.ts`) makes the same
`WrittenText`: blocks in HTML. From there on `publishWritten` of `engine.books` cuts the chapters at the titles, and nobody asks for the kind again.
`saved-page/` takes the parts of an MHTML apart: the page goes to `read-page.ts`, and its pictures and style sheets are found by their addresses.
**It guesses last:** any text can be a plain one, so the other kinds are asked first, and a file with a byte 0 is none.

## Its door
`@app/engines/plain`: `enginePlain`, the manifest. The registry finds the engine by the content of a file and gets a
`BookOpener`, which keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the numbers of the chapters, which `cut-blocks.ts` of `engine.books` gives, are in the records of every reader: whoever cuts or finds
titles in another way moves the places in their books.

## Switches
Free. Switch: release. When it is off, the reader notices: plain-text files do not open. The shelf stays and says why.

## How to extend it
- **A word with which chapters begin** in another language: `CHAPTER` in `written/guess-titles.ts` of `engine.books`.
- **A mark of SFB:** `BLOCKS` or `LINES` in `read-sfb.ts`, and its look in `plain-styles.ts`.
- **An encoding:** `readLetters` in `read-file.ts`.
- **Another kind of text:** a reader that returns a `WrittenText`, its question in `opener.ts`, and its tests with the kit.

## How to remove it
Delete this folder, its door `./plain` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, its line in
`app/build/name-chunks.ts` and the package `marked`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
