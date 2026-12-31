# feature.library

## What it is for
The shelf: the screen under all others, with the reader's books. On top the one to continue, from eight books on a field to find
one, then the planks: started, new, the shelves of the reader, finished, wanted (`shelfOf` of `core.library` says which). Reading moves a book by itself; the
ribbon on its cover and the plates in its sheet move it by hand. A finished book asks for up to five paws and a sentence, and shows
its spine among the others, below the goal of the year. "What shall I read now?" catches a book that suits the time there is. The
wishes have the order of the reader, and may be books of paper: a title, nothing more. A tap on a cover opens the book; its three
dots open its sheet, which leads to the shelves of the reader too: collections, on several of which a book can stand. A book without a cover gets one that is drawn from its title. The title of the screen is the name of the hedgehog; the dots
at the top lead to the menu. In Settings: the folder for books, how much space they use, and what the browser has promised.

## Its door
`app/src/features/library/index.ts`: `featureLibrary`, the manifest. Nobody else needs more: the shell finds the screen
there, under the slots `main.shelf`, `sheet.menu`, `sheet.book` (the dots), `sheet.pick-book`, `sheet.finished-book`, `sheet.wishes`, `sheet.year-goal`, `sheet.choose-own-shelf`, `sheet.own-shelf`, `sheet.fill-own-shelf` (these two get the id of a shelf) and `alert.remove-book`, and under `app.has-book` the answer whether a book is on the shelf, and under `app.to-continue` the one to go on with.

## Hears and sends
Hears `book.added` (reads the shelf anew), `position.changed` (moves one book to the top) and `book.finished` (writes
`isFinished` and the day into the book, and lets `finished-now.ts` ask how it was). Sends `book.removed`, once, after a removed book is off the shelf, and for what a reader says by hand on the sheet `position.changed` and `book.finished` (`reading-state.ts`).

## Data it owns
`yearGoal` (`year-goal.ts`), `ownShelf` (`own-shelves.ts`), and of `book` what the reader says of it: `isFinished`, `finishedAt`, `wish`, `opinion`, `paper` (`choose-shelf.ts`).
It reads `edition` and `session`, and changes `place` for "From the start". The farthest place of the sessions leads back. The import writes the first two, the reading screens the others. **A removed book** is only hidden for six seconds (`removal.ts`); then `take-off-shelf.ts` frees its space.

## Switches
None: a reader who cannot reach the books cannot read. It is free. While no engine can open a file, "Add book" is not there
and a drop is turned away.

## How to extend it
**While books come:** `use-bringing.ts` opens the window of the hedgehog, `alert.bringing`; the line of `ui/import-line.tsx` stays below it. What came of them: `ui/import-answers.tsx`, fetched with the first answer.
The way of a book onto the screen: `shelf-store.ts` reads the records, `arrange-shelf.ts` puts them in order, `ui/planks.tsx` draws the shelves and `ui/shelf-place.tsx` one book. What needs a book on the shelf comes with the first one, what a touch opens still later: a new file goes into a list of `app/build/shelf-chunks.ts`.
**An order, or something more to say about a book:** in `arrange-shelf.ts`, which only calculates; the test is beside it.
**Another way in for files:** `handOver` of `platform.files`, as the first run does; the progress and the answers are there already.
**A tap on a cover:** in `open-book.ts`. While the reading screen or every engine is off, a cover is a picture and no button.
**The per cent** comes by itself as soon as an `edition` has its `outline`. Until then the shelf says "Started". **Something else to do with a book:** in `ui/book-rows.tsx`. **A text:** its key in both files of `words/`. **A row in the menu**
belongs to its feature: the field `menu` of its manifest. **Finding a book:** `use-search.ts`; what fits, `core.library` decides.
**The hedgehog as the title** comes from the slot `shelf.companion` of its module (`ui/companion-corner.tsx`).
`tests/e2e/pages/shelf/` holds the app with books in the real storage. A list that grows long is built in steps (`use-growing-count.ts`). `many-books.spec.ts` holds each piece of work of the page with 500 books under 50 ms of the processor; frames by the clock are looked at by hand.

## How to remove it
It cannot be removed: `main.shelf` is the home screen of `shell.layers` (`HOME_SCREENS`), below everything else.
