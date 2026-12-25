# Wave 1: what proves each criterion

W1-56 asks for this table. A criterion stands in `docs/SPEC.md` §9; here is the test that fails when it stops being true.
"Yes" means: tested on every push or every week. "In part" and "open" say what is missing. Read on 2026-12-25.

| AC | Proven | By |
|---|---|---|
| AC-01 texts in both languages | yes | `app/src/shell/words/` (unit), the lint rule on literal texts, and the matrix in both languages |
| AC-02 the first run | yes | `tests/e2e/pages/prepared-app/first-run.spec.ts` |
| AC-03 three bundled books | **open** | W1-50 waits for the legal check; the first run offers "Add your own book" alone |
| AC-04 a book comes in | yes | `shipped/ways-in.spec.ts`: EPUB 2, EPUB 3 and KEPUB, each by pick, drop, share and open-with, with a wrong ending in its name and its fingerprint compared. Share and open-with are played: no test can press the button of another app |
| AC-05 a still page | yes | `pages/reader/bars.spec.ts` (the quiet line), `rest` in the matrix, `pages/book-pages/turning.spec.ts` (no frame, no timer) |
| AC-06 the three tap zones | yes | `pages/reader/reading.spec.ts`, `bars.spec.ts` |
| AC-07 bars move no text | yes | `pages/reader/bars.spec.ts` |
| AC-08 the Text sheet | yes | `pages/reader/text-sheet.spec.ts`, `own-fonts.spec.ts`, `own-colours.spec.ts` |
| AC-09 contents | yes | `pages/reader/bars.spec.ts`; the lists saved for each sample in `packages/engines/src/formats/epub/contents/` |
| AC-10 a book remembers its letters | yes | `app/src/features/reader/text-settings.test.ts`, `text-sheet.spec.ts` (restart) |
| AC-11 the same sentence | yes | `pages/book-pages/places.spec.ts` (ten of ten places in each book) |
| AC-12 Bulgarian letterforms | yes | `pages/book-pages/fonts.spec.ts` |
| AC-13 contrast in both looks | yes | `contrast` in the matrix, `support/look-contrast.test.ts` |
| AC-14 no frame at rest | yes | `pages/layers/rest.spec.ts`, `pages/reader/movement.spec.ts`, `rest` in the matrix |
| AC-15 nothing covered or cut | yes | the matrix with its proofs, `matrix/proof.spec.ts` |
| AC-16 one page or two | yes | `pages/layers/pages.spec.ts` and the rules of `shell/layers` (unit) |
| AC-17 the reader on a wide window | yes | `pages/reader/wide.spec.ts`; no real Fold has shown it |
| AC-18 fold, turn, resize | yes | `wide.spec.ts`, `pages/layers/pages.spec.ts` |
| AC-19 keys | in part | the website: `pages/reader/keys.spec.ts`; Android volume keys: `tests/e2e/android/` on an emulator. No Bluetooth page turner has been tried |
| AC-20 Back closes the top layer | yes | `pages/layers/alert.spec.ts`, `order.spec.ts`, `screen-history.books.test.ts` |
| AC-21 the session record | yes | `pages/reader/session.spec.ts`, `pages/recorder/tabs.spec.ts`, and `core.metrics` (unit) |
| AC-22 without a connection | yes | `shipped/first-book.spec.ts` |
| AC-23 Settings and help | yes | `prepared-app/settings.spec.ts`, `shipped/help.spec.ts` |
| AC-24 without a module | yes | `pages/app/off.spec.ts`, and every week `pnpm test:removal` |

## Left before the wave is closed
- W1-50 and with it AC-03 and the last part of W1-51: the answers of a lawyer.
- By hand, on the Poco: TalkBack through a book, one hour of reading, the app killed while reading.
- Moni reads every text once in both languages.
