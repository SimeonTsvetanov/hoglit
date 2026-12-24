# feature.reader

## What it is for
The reading screen: a book opens at the place where the reader was, a tap on the edge turns the page, the place is kept, and the
reading is recorded. Around the page stands nothing but one quiet way out. It lays out no text itself: `engine.pages` does.

## Its door
`app/src/features/reader/index.ts`: `featureReader`, the manifest, and `UNSHOWN_BOOK`, the kind of its record, for tests.
The screen is `full.reader`. A feature opens it with `openScreen("full.reader", { bookId })`.

## Hears and sends
Sends `position.changed` after a turn, once the new `place` is stored: whoever hears it reads the record. Hears nothing yet.
**An end counts when somebody came to it by reading,** not by a jump, and not by pages turned faster than anybody reads
(`canBeReadIn` of `core.sessions`). `chapter.ended`: a turn leads past the next entry of the contents, or the book ends; none for
a book without two entries. `book.finished`: once for each book, when its last page is reached so, or is read where the book was
opened. The whole rule stands at the top of `what-was-read.ts`. `session.ended` comes from `shell.recorder`. `note.changed` comes with wave 3.

## Data it owns
`unshownBook`: a book that is being opened and has shown no page yet ([001](../../../../docs/adr/001-what-a-reader-keeps.md)).
It also writes `place` of `core.locator`, and reads `book` and `edition`.

## Switches
None: a reader cannot be without it. It is free. When the engine of a book is off, the screen says so and leads back.

## How to extend it
The way of a book: `open-for-reading.ts` reads what is kept and opens the pages, `read-open-book.ts` turns them, `keep-place.ts`
writes the place, `record-session.ts` tells the recorder and sends the ends, `reading.ts` holds it from the first moment to the
last, `use-reading.ts` joins that to React, `ui/reader-screen.tsx` draws it. **What happens with a turn:** in `read-open-book.ts`.
**To go to a place,** as from the contents: `jump` of the `Reading`. **Another touch or key** calls `touch` of `OpenReading`, from
`reading.ts`, as `onTap` does. **Where a tap does something:** in `choose-turn.ts`; the middle is free for the bars of W1-34.
**How a page looks:** size, line height and colours in `ui/reader-screen.css`, font, margins and columns in `page-dress.ts`; the
colours and margins count from W1-36 on. **Something over the page:** in `PageFrame`, and never over the text: the screen matrix
finds what lies over `[data-book-pages]`.
**A book that ends the app** is marked by `mark-unshown.ts` before it opens. `find-held-back.ts` finds the mark at the next
start, and the shell then shows the shelf with a note. `tests/e2e/pages/reader/` holds the app with one prepared book.

## How to remove it
It cannot be removed: the app is of no use without it, so the module plan lets nobody switch it off, and the removal test leaves
it out.
