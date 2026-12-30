# engine.convert

## What it is for
Writes an opened book as a file of another format, with pictures that an e-ink reader can show, and cuts and joins recordings without
changing their sound. It reads any `Publication`, so every format with pages can be converted; of recordings MP3, M4B and M4A. It saves nothing and asks nothing: that is `feature.converter`.

## Its door
`@app/engines/convert`.
- `loadConverter()`: loads the `Converter`, because few need it:
  - `findPossible(book)`: `Possible`, what the book is and what it can become;
  - `convertBook(book, wishes, followed)`: by `Wishes` a `Converted`, the new file with a `Report` on its pictures. `Followed` hears how far it is and can stop it.
- `loadSoundConverter()`: loads the `SoundConverter`:
  - `findSoundTargets(file, sound)`: what a recording can become; nothing when it cannot be cut without loss;
  - `convertSound(file, sound, target, followed)`: a `MadeSound`, the new file with a `SoundReport`.
- `engineConvert`: the manifest.

## Hears and sends
Nothing.

## Data it owns
None.

## Switches
None: without `feature.converter` nobody calls it.

## How to extend it
The way of a book, folder by folder: `content/` reads it, chapter by chapter, and joins the pages of a PDF; `tree/` makes a clean tree of a
chapter; `pictures/` draws anew what a device may not show; `epub/` writes the tree as XHTML; `blocks/` makes paragraphs of it for the
formats without XHTML, which `text/` and `word/` write; `comic/` puts pages into a CBZ; `pack-files.ts` puts files into a ZIP. Recordings have `sound/`: `mp3/` and `mp4/` each read and write one kind (`Packing`), and
the new file is a list of pieces, new ones and stretches of the old file, so that ten hours never lie in the memory.
- **A new format:** a `Writer` and its line in `convert-book.ts`. Recipe: `docs/EXTENDING.md`, "A file for another reader".
- **A device that shows a picture wrongly:** its rule in `pictures/repair-picture.ts` with where it was read, and a line in
  `docs/adr/004-how-a-book-is-converted.md`, which has the reasons for all of them.

Pictures need a browser (`OffscreenCanvas`): `tests/e2e/shipped/converter.spec.ts` tries them. After a change in `epub/` run EPUBCheck over a new file by hand.

## How to remove it
Delete this folder, its door `./convert` in `packages/engines/package.json` and its two lines in `app/src/modules.ts`.
What else goes, and what stays: `docs/STACK.md`, "The removal test".
