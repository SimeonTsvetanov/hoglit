# feature.library

## What it is for
The shelf: the screen under all others, with the reader's books. On top the one to continue, then the others, the last used
first; below them "Add". A tap on a cover opens the book. A book without a cover gets one that is drawn from its title.

## Its door
`app/src/features/library/index.ts`: `featureLibrary`, the manifest. Nobody else needs more: the shell finds the screen
there, under the slot `main.shelf`, and under `app.has-book` the answer whether a book is on the shelf.

## Hears and sends
Hears `book.added` (reads the shelf anew), `position.changed` (moves one book to the top) and `book.finished` (writes
`isFinished` into the book, and stops offering it). Sends nothing yet; `book.removed` comes with W1-45.

## Data it owns
None. It reads `book`, `edition` and `place`, and changes `book.isFinished` alone. The import writes the first two, the
reading screen the third.

## Switches
None: a reader who cannot reach the books cannot read. It is free. While no engine can open a file, "Add" is not there
and a drop is turned away.

## How to extend it
The way of a book onto the screen: `shelf-store.ts` reads the records, `arrange-shelf.ts` puts them in order, `ui/` draws.
**An order, or something more to say about a book:** in `arrange-shelf.ts`, which only calculates; the test is beside it.
**Another way in for files:** hand them to `add` of `book-import.ts`; the progress and the answers are there already.
**A tap on a cover:** in `open-book.ts`. While the reading screen or every engine is off, a cover is a picture and no button.
**The per cent** comes by itself as soon as an `edition` has its `outline`. Until then the shelf says "Started".
**A colour for drawn covers:** a value in every look, a class with its ink in `ui/book-cover.css`, the count in `drawn-cover.ts`.
**A text:** its key in both files of `words/`. The button to Settings is here only until the hedgehog's page has it.
`tests/e2e/pages/shelf/` holds the app with books in the real storage. A list that grows long is built in steps
(`use-growing-count.ts`). `many-books.spec.ts` holds each piece of work of the page with 500 books under 50 ms of the
processor; frames by the clock are looked at by hand.

## How to remove it
It cannot be removed: `main.shelf` is the home screen of `shell.layers` (`HOME_SCREENS`), below everything else.
