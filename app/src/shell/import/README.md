# shell.import

## What it is for
The one way in for every book. It takes picked or dropped files one after another, finds the engine that knows each by its
content, keeps the original and the cover, counts the text, writes the records, and says what became of each. A refused file
changes nothing; what a killed app has left is finished or named at the next start. It draws nothing: it answers with codes.

## Its door
`app/src/shell/import/index.ts`.
- `importBooks`: files in, one `ImportAnswer` for each out: added, already there, or refused with a failure. `ImportOptions`:
  a screen can hear the `ImportProgress`, how much is kept and which `BookOnItsWay` it is, and stop at once: the file that is under way is let go of (`stop-reading.ts`).
- `tellUnderWay`, for the shelf alone, says it to all; `useUnderWay` hears it (`UnderWay`), as the hedgehog does that brings the book.
- `useCanImport`: whether any engine that is on opens a book; `useCanOpenTexts`: one that is no recording. `isInstalled`: whether the app has a window of its own.
- `finishLeftImports`, for `show-app.tsx` alone: clears up at the start; `addNewFromFolder`: hands over what is new in the folder for books (Android). `claimShelf`, `waitForShelf`: keep imports out;
  `keepWithFiles`: files that come with their records, as out of a backup; `createMendingFiles`, for `main.android.ts`: `MendingFiles`, which read a lost cover from its book again; `removeUnnamed`, only while they are out: frees the space of files that no record names. `checkCover`: whether the shelf can show a picture without harm. `gatherBooks`: which files are one book, a `GatheredBook`.
- `ARRIVAL`, `PERSISTENCE_REQUEST`: the kinds, with `Arrival` and `PersistenceRequest`. `shellImport`: the manifest.

## Hears and sends
Sends `book.added`, once for each book that is new on the shelf or back on it, after all of it is kept.

## Data it owns
The kinds `arrival`, a file on its way, and `persistenceRequest` ([why](../../../../docs/adr/001-what-a-reader-keeps.md)). It
also writes `book`, `edition` and `file` of `core.library`, and the bytes in `platform.storage`.

**The order of writing** keeps the shelf whole, whenever the app ends: arrival, bytes, fingerprint in the arrival,
cover, `edition`, `book`, `file`, event, arrival away. A failure takes back what came before it, and the arrival says
"refused" until the answers are out; what cannot be taken back is for the next start (`left-arrivals.ts`). **One import
at a time,** in all windows together (`shelf-claim.ts`): others wait, also to remove a book.

## Switches
None: without it there are no books. What the reader can add depends on the engines that are on.

## How to extend it
**A new way in** (a catalogue, sharing) makes `GivenFile`s and calls `importBooks`. **A new format** needs nothing here
([recipe](../../../../docs/EXTENDING.md)). **One that will never open** gets a row in `formats.ts`, so that its name is said.
**A new step** goes into `import-file.ts`, `ORDER` in `order-of-writing.test.ts` and the cases of `left-arrivals.test.ts`.
**A record that names a file** gets its line in `unnamed-files.ts`. **Sound files** that belong together become one before all this (`gather-books.ts`): the engine says which.

## How to remove it
It cannot be removed: every screen that takes a file calls it. Its storage step stays for ever.
