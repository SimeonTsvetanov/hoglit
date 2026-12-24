# engine.epub

## What it is for
Opens EPUB 2, EPUB 3 and KEPUB (the EPUB of Kobo readers), and reads what a book says about itself. It cleans no
chapter and draws none: that is the work of `engine.pages`. It opens no book that a shop has locked.

## Its door
`@app/engines/epub`: `engineEpub`, the manifest. Nobody else names the engine: the registry finds it by the content of a
file and gets a `BookOpener` (`@app/core/contracts`), which keeps the promises of `OPENER_KIT`. To read the code, begin
with `opener.ts`: it follows a book from the archive to the `Publication`.

## Hears and sends
Nothing.

## Data it owns
None. An open book holds the list of its files; every part is unpacked anew when somebody asks for it.

## Switches
Free. Release: it sleeps in `DORMANT` until the app can keep where somebody reads (W1-30). When it is off, EPUB files do
not open: the shelf stays and says why.

## How to extend it
- **Chapters, contents and pictures in the text** (W1-18): `chapters.ts` holds only the bare text of a chapter today. Its
  form, `Chapters`, stays. Give `ChapterSource` what it needs more, in `opener.ts`: `pictures` for the names (`nameOf`) and
  `listed.items` for the contents of EPUB 3, the item with the property "nav". For those of EPUB 2, `readPackage` also has
  to keep the attribute `toc` of `<spine>`. The path of a link comes from `paths.ts`.
- **A limit** (`limits.ts`) may grow and never shrink. Its reason stands in
  `docs/adr/003-where-the-files-of-books-lie.md`.
- **Another way to write a title, a series or a cover:** a function in `describe-epub.ts` or `pictures.ts`, with a line of
  the real file in its test. The XML is read by `markup/`, which forgives mistakes and follows no entity.
- **A book that does not open** although it should: make it small with `makeEpub` (`test/epub-files.ts`) and test it.
- **Another format** is an engine of its own: `docs/EXTENDING.md`, "A book format".

## How to remove it
Delete this folder, its door `./epub` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, its line
in `app/src/dormant.ts`, and `tests/e2e/pages/epub/` with its line in the `vite.config.ts` there. What else goes, and what
stays: `docs/STACK.md`, "The removal test".
