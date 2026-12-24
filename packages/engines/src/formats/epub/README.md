# engine.epub

## What it is for
Opens EPUB 2, EPUB 3 and KEPUB (the EPUB of Kobo readers): what a book says about itself, its contents and printed pages,
each chapter with its length. It opens no book that a shop has locked, and draws nothing.

**It translates a chapter:** addresses become names, and a program has no translation. What a page may show is decided in one
place for every format, by `engine.pages`, which cleans. That may take an element away but never its text, which was counted.

## Its door
`@app/engines/epub`: `engineEpub`, the manifest. Nobody else names the engine: the registry finds it by the content of a
file and gets a `BookOpener` (`@app/core/contracts`), which keeps the promises of `OPENER_KIT`. To read the code, begin
with `opener.ts`, which follows a book from the archive to the `Publication`; then `chapter/read-chapter.ts`.

## Hears and sends
Nothing.

## Data it owns
None. An open book holds the list of its files; every part is unpacked anew when somebody asks for it.
**How fast** (Chromium, 2026-12-24, a loaded computer): a chapter of 140,000 characters kept the page busy for 5 to 28 ms at
a time; slowed four times 18 to 34, and once 96. So there is no worker; a chapter ten times as long may need one.

## Switches
Free. Release: it sleeps in `DORMANT` until the app can keep where somebody reads (W1-30). When it is off, EPUB files do
not open: the shelf stays and says why.

## How to extend it
- **An element or an attribute:** a word in `chapter/html-names.ts`, and an element also in `test/random-chapters.ts`. Then run
  `pnpm e2e pages/epub`: in a thousand random chapters a browser has to find the text that was counted.
- **Another list of contents:** a reader beside `readNcx` (`contents/read-contents.ts`), and its line in `find-contents.ts`.
- **A limit** (`limits.ts`) may grow and never shrink: `docs/adr/003-where-the-files-of-books-lie.md`.
- **Another way to write a title, a series or a cover:** a function in `describe-epub.ts` or `pictures.ts`, with its test.
- **A book that is read wrong:** make it small with `openChapters` (`test/open-made.ts`) and test it.
- **Another format** is an engine of its own: `docs/EXTENDING.md`, "A book format".

## How to remove it
Delete this folder, its door `./epub` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, its line
in `app/src/dormant.ts`, and `tests/e2e/pages/epub/` with its line in the `vite.config.ts` there. What else goes, and what
stays: `docs/STACK.md`, "The removal test".
