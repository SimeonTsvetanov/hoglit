# feature.reader

## What it is for
The reading screen: a book opens at the place where the reader was, a tap on the edge turns the page, the place is kept, and the
reading is recorded. Below the page stands one quiet line; a tap in the middle lays two bars over the text, from which the
contents open. It lays out no text itself: `engine.pages` does.

## Its door
`app/src/features/reader/index.ts`: `featureReader`, the manifest, and `UNSHOWN_BOOK` and `HINT`, its kinds, for tests.
The screens are `full.reader` and, over it, `sheet.contents`; both are opened with `{ bookId }`.

## Hears and sends
Sends `position.changed` after a turn, once the new `place` is stored: whoever hears it reads the record. Hears nothing yet.
**An end counts when somebody came to it by reading,** not by a jump, and not by pages turned faster than anybody reads
(`canBeReadIn` of `core.sessions`). `chapter.ended`: a turn leads past the next entry of the contents, or the book ends; none for
a book without two entries. `book.finished`: once for each book, when its last page is reached so, or is read where the book was
opened. The whole rule stands at the top of `what-was-read.ts`. `session.ended` comes from `shell.recorder`. `note.changed` comes with wave 3.

## Data it owns
`unshownBook`: a book that is being opened and has shown no page yet. `hint`: that the bands over the first book were shown
([001](../../../../docs/adr/001-what-a-reader-keeps.md)). It also writes `place` of `core.locator`, and reads `book`, `edition` and `session`.

## Switches
None: a reader cannot be without it. When the engine of a book is off, the screen says so and leads back.

## How to extend it
The way of a book: `open-for-reading.ts` opens the pages, `read-open-book.ts` turns them, `keep-place.ts` writes the place,
`record-session.ts` tells the recorder and sends the ends, `reading.ts` holds it from the first moment to the last,
`use-reading.ts` joins that to React, `ui/reader-screen.tsx` draws it.
**A sheet over the page** asks `useOpenPage` (`open-page.ts`) where the reader is, and goes to a place with its `goTo`: Back then
returns. Its button stands in `ui/bars.tsx`. **What the line says:** `describe-position.ts`. **Another touch or key** calls
`touch` or `turn` of the `Reading`. **Where a tap does something:** in `choose-turn.ts`.
**How a page looks:** `ui/reader-screen.css` and `page-dress.ts`. **Something over the page:** in `.reader-middle`, so that no word
moves (`shownPlaces` of the tests), and only when asked for: the screen matrix finds what lies over `[data-book-pages]`.
**A book that ends the app** is marked by `mark-unshown.ts` before it opens. `find-held-back.ts` finds the mark at the next
start, and the shell then shows the shelf with a note. `tests/e2e/pages/reader/` holds the app with one prepared book.

## How to remove it
It cannot be removed: the app is of no use without it, so the removal test leaves it out.
