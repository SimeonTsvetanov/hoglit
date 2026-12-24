# shell.import

## What it is for
The one way in for every book. It takes picked or dropped files one after another, finds the engine that knows each by its
content, keeps the original and the cover, writes the records, and says what became of each. It shows nothing: the words of a
refusal belong to the module that refused. It asks the browser, seldom, to promise that it keeps the data.

## Its door
`app/src/shell/import/index.ts`.
- `importBooks`: files in, one `ImportAnswer` for each out: added, already there, or refused with a code. `ImportOptions`: a
  screen can hear the `ImportProgress` and stop after the file that is under way.
- `useCanImport`: whether any engine that is on opens a book. Without one, offer no way to add.
- `ARRIVAL`, `PERSISTENCE_REQUEST`: the kinds, with `Arrival` and `PersistenceRequest`. `shellImport`: the manifest.

## Hears and sends
Sends `book.added`, once for each book that is new on the shelf or back on it, after all of it is kept.

## Data it owns
The kinds `arrival`, a file on its way, and `persistenceRequest`
([every field and why](../../../../docs/adr/001-what-a-reader-keeps.md)). It also writes `book`, `edition` and `file` of
`core.library`, and the bytes in `platform.storage`.

**The order of writing** keeps the shelf whole, whenever the app ends: arrival, bytes, fingerprint in the arrival, cover,
`edition`, `book`, `file`, event, arrival away. A failure takes back what came before it. What cannot be taken back keeps its
bytes and its arrival, so the next start can finish the book.

## Switches
None: without it there are no books. What the reader can add depends on the engines that are on.

## How to extend it
**A new way in** (a catalogue, sharing) makes `GivenFile`s and calls `importBooks`. **A new format** needs nothing here:
it is an engine whose manifest has `opens`; its recipe comes with `engine.epub`. **A new step** of an import goes into
`import-file.ts`, and its call into `ORDER` in `order-of-writing.test.ts`. The tests there then let that step fail, and let the
app end just before it. **Recordings** (wave 2): `medium` in `put-on-shelf.ts`.
Not here yet: clearing up after an app that ended in the middle, W1-20, from the arrivals and the list of stored files.

## How to remove it
It cannot be removed: every screen that takes a file calls it. Its storage step stays for ever.
