# feature.library

## What it is for
The shelf: the screen under all others, with the reader's books. On top the one to continue, then the others, the last used
first; before them the cover "Add book". The title of the screen is the name of the hedgehog; "Home" is there for a screen reader, or without the hedgehog. The three dots at the top lead to the menu, and that to every other screen; "Add book" stands there too. From eight books on there is a field to find one. A tap on a cover or its title opens the book; its three dots open the sheet of the book: go on,
begin anew, finished or not, "Remove from the shelf". A book without a cover gets one that is drawn from its title. On a phone that can keep books in a folder, the first "Add book" asks where they are to live (`alert.book-place`), and from then on they are copied into the folder. In Settings: the folder for books, where the app can have one, how much space the books use, and what the browser has promised.

## Its door
`app/src/features/library/index.ts`: `featureLibrary`, the manifest. Nobody else needs more: the shell finds the screen
there, under the slots `main.shelf`, `sheet.menu`, `sheet.book` (the dots) and `alert.remove-book`, and under `app.has-book` the answer whether a book is on the shelf.

## Hears and sends
Hears `book.added` (reads the shelf anew), `position.changed` (moves one book to the top) and `book.finished` (writes
`isFinished` into the book, and stops offering it). Sends `book.removed`, once, after a removed book is off the shelf, and for what a reader says by hand on the sheet `position.changed` and `book.finished` (`reading-state.ts`).

## Data it owns
None. It reads `book`, `edition`, `place` and `session`, and changes `book.isFinished`, and `place` for "From the start". The
farthest place of the sessions leads back. The import writes the first two, the reading screens the others. **A removed book** is only hidden for six seconds (`removal.ts`); then `take-off-shelf.ts` frees its space.

## Switches
None: a reader who cannot reach the books cannot read. It is free. While no engine can open a file, "Add book" is not there
and a drop is turned away.

## How to extend it
**While books come:** `use-bringing.ts` opens the window of the hedgehog, `alert.bringing`; the line of `ui/import-line.tsx` stays below it. What came of them: `ui/import-answers.tsx`, fetched with the first answer.
The way of a book onto the screen: `shelf-store.ts` reads the records, `arrange-shelf.ts` puts them in order, `ui/` draws.
**An order, or something more to say about a book:** in `arrange-shelf.ts`, which only calculates; the test is beside it.
**Another way in for files:** `handOver` of `platform.files`, as the first run does; the progress and the answers are there already.
**A tap on a cover:** in `open-book.ts`. While the reading screen or every engine is off, a cover is a picture and no button.
**The per cent** comes by itself as soon as an `edition` has its `outline`. Until then the shelf says "Started".
**A colour for drawn covers:** a value in every look, a class with its ink in `ui/book-cover.css`, the count in `drawn-cover.ts`.
**Something else to do with a book:** in `ui/book-rows.tsx`. **A text:** its key in both files of `words/`. **A row in the menu**
belongs to its feature: the field `menu` of its manifest. **Finding a book:** `use-search.ts`; what fits, `core.library` decides.
**The hedgehog as the title** comes from the slot `shelf.companion` of its module (`ui/companion-corner.tsx`).
`tests/e2e/pages/shelf/` holds the app with books in the real storage. A list that grows long is built in steps
(`use-growing-count.ts`). `many-books.spec.ts` holds each piece of work of the page with 500 books under 50 ms of the
processor; frames by the clock are looked at by hand.

## How to remove it
It cannot be removed: `main.shelf` is the home screen of `shell.layers` (`HOME_SCREENS`), below everything else.
