# feature.reader

## What it is for
The reading screen: a book opens where the reader was, a tap on the edge turns the page, and the reading is recorded. Below the page
stands one quiet line; a tap in the middle lays two bars over it, from which the contents and the look of the text open.

## Its door
`app/src/features/reader/index.ts`: `featureReader`, the manifest, and `UNSHOWN_BOOK`, its kind, for tests.
The screens are `full.reader` and, over it, `sheet.contents`, `sheet.text`, `sheet.own-colours` and `sheet.book-note` (a note of the book whose mark was tapped: `follow-link.ts`) and `alert.picture` (a picture of the book, looked at closely: `picture/`); all are opened with `{ bookId }`. Settings opens `sheet.text-of-new-books`, and the colours without a book.

## Hears and sends
Sends `position.changed` after a turn, once the new `place` is stored: whoever hears it reads the record. Hears nothing yet.
`chapter.ended` and `book.finished`: **an end counts when somebody came to it by reading,** not by a jump, and not by pages turned
faster than anybody reads. The whole rule stands at the top of `what-was-read.ts`. `session.ended` comes from `shell.recorder`.

## Data it owns
`unshownBook`: a book that is being opened and has shown no page yet. `hint` of `shell.layers`: that the bands over the first book were shown
([001](../../../../docs/adr/001-what-a-reader-keeps.md)). It also writes `place` of `core.locator`, `readingSettings`, `ownFont` and
`ownPageColours` of `core.library`, and reads `book`, `edition` and `session`.
**A book remembers** font, size, line spacing, whether its own style counts, and how a comic fits the window. **Page colour, margins, warm light and `flow`** are the same for all books.

## Switches
None: a reader cannot be without it. When the engine of a book is off, the screen says so and leads back.

## How to extend it
The way of a book: `open-for-reading.ts` opens the pages, those of a comic with `engine.fixed`, `read-open-book.ts` turns them, `keep-place.ts` writes the place,
`record-session.ts` sends the ends, `reading.ts` holds it from first to last, `read-in-dress.ts` dresses it, `ui/` draws it.
**A sheet over the page** asks `useOpenBook` (`shell.reading`) where the reader is, and goes to a place with its `goTo`: Back then
returns. Its button stands in `ui/bars.tsx`. **What the line says:** `describe-position.ts`. **Another touch** calls
`touch` or `turn` of the `Reading`. **Where a tap does something:** in `choose-turn.ts`. **Keys:** `use-turn-keys.ts`. **Scrolled down** (`flow: "roll"`): `hearFinger` in `reading.ts`; no tap turns there, a scroll counts as a turn. **Two pages:** `spread.ts`, chosen in `ui/wide-rows.tsx`; off the hinge: `[data-hinge]`.
**How a page looks:** `page-dress.ts`, from `text-settings.ts`; steps in `text-steps.ts`, colours in `shell.look`. **Fonts:**
`reading-fonts.ts`, each with a line in `app/build/reading-fonts.ts`; `follow-font.ts` brings the chosen one. All four have Bulgarian
letters. **Fonts of the reader:** `own-fonts.ts` has the list and "Undo"; `font-files/`, loaded by "Add a font", reads the files; a WOFF2
says its family only by its file name where the browser cannot unpack Brotli. **Warm light:** `ui/warm-light.tsx`, a layer beside `.reader` over the whole screen; its line `ui/warm-light-row.tsx`. **Own colours:** `use-own-colours.ts`, `ui/own-colours-sheet.tsx`. **Another choice:** a line in `ui/text-sheet.tsx`, a field in `core.library`. **Something over the page:** in
`.reader-middle`, so that no word moves (`shownPlaces` of the tests), and only when asked for: the matrix finds what covers `[data-book-pages]`.
**A book that ends the app** is marked by `mark-unshown.ts` before it opens; `find-held-back.ts` finds the mark at the next start.

## How to remove it
It cannot be removed: the app is of no use without it, so the removal test leaves it out.
