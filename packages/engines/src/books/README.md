# engine.books

## What it is for
What the engines for texts share, so that a new format is only the part that is new: the files in a ZIP within limits, markup as a
tree, the way of a chapter into HTML, and the count of its text. The same way for all formats means the same text, letter by
letter, for the pages, the places and the statistics.

## Its door
`@app/engines/books`, in the order in which a format needs it. `src/formats/epub/opener.ts` shows all of it at work.
- `openArchive` gives an `Archive` (`createFinder` finds a path in it), within `ARCHIVE_LIMITS` (`ArchiveLimits`); `resolveAddress` and `resolvePath` find a file by what another one writes, as a `BookAddress`. No text above `MOST_TEXT_BYTES` is read into a tree.
- `decodeText` makes a text of bytes, in the encoding that `findEncoding` finds; `readMarkup` (XML) and `readHtml` make a tree of
  `MarkupElement`s, which `elementsIn`, `attributeOf`, `attributesOf`, `textOf` and `walk` look through. `makeElement` makes one.
- A book of HTML files is `makePages` of a `PageSource`, with the `FilePictures` of `collectPictures`. For old files: `guessEncoding`, `languageOf`, `u8`, `u16`, `u32`.
- `makeChapter` turns such a tree into a `ReadChapter`: HTML without an address, and its measures. `freeOfAddresses` does the same for a style sheet. `findPictureType` tells what a picture is by its first bytes.
- `createPublication` makes the `Publication` of `BookParts`; the contents are `BookLists` of `ContentsLine`s.
- A format that names no chapters makes a `WrittenText`: blocks (`Content`, made with `write` and `joinLines`) and `WrittenNote`s. `publishWritten`
  cuts it at its headings into a `Publication`, with its `WrittenPictures`. `guessHeading`, `guessTitles` and `dropListedTitles` find titles that nobody marked.
- `layOutZip` plans a ZIP of `ZipEntry`s around files that it never reads, with the help of `checksumOf` and `joinBytes`; `readLinkName` gives the
  `LinkGoal` that `makeChapter` has written into a link, and `MarkupAttribute` is one attribute in a tree.
- A printed page is `findParagraphs` of its `PlacedLine`s, with `joinCutTexts`; `cleanTitle` and `splitAuthors` read what its program wrote. `openLine` gives the `WorkerLine` to a worker.
- `failDamaged`, `failLocked`, `failWithPassword`, `failNotUnpacked` and `failTooLarge` say why a book does not open; `isDamage` tells a broken part from a lost file.
- `engineBooks`: the manifest. The kit, for tests: `fileOf`, `watchFile`, `makeNoise`, `packFiles`, `findListLine`, `bodyOf`, `textOfBody`,
  `chapterOf`, `outlineOf` and `followInOneThread` (a `WorkerStandIn`) from `@app/engines/books/kit`.

## Hears and sends
Nothing.

## Data it owns
None. The numbers of chapters and letters that come out of here are in the records of every reader: a change that counts another
text moves their places. The saved outlines in `src/formats/epub/contents/` turn red then.

## Switches
None: without a format nobody loads it.

## How to extend it
- **An element or an attribute:** a word in `chapter/html-names.ts`, and an element also in `test/random-chapters.ts` of `engine.epub`.
- **Something that a second format needs too:** move it here from the first one, with its test, and name it at the door.

## How to remove it
It goes only with every engine that needs it: `docs/STACK.md`, "The removal test".
