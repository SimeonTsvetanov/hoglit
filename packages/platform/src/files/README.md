# platform.files

## What it is for
Lets files reach the app: the reader picks them in the file window of the system or drops them on the window. A file comes
with its name and can be read a part at a time; no byte is read before somebody asks. The module sends nothing anywhere
and keeps nothing. What is in a file, and what becomes of it, is the work of `shell.import`.

## Its door
`@app/platform/files`: `filesPort` and `FilesPort` (`pick`, `receiveWith`); `GivenFile`, `Delivery`, `RefusedItem` and
`FileReceiver`; the manifest `platformFiles`.
A body: `createWebFiles` from `./files/web`. For tests, from `./files/kit`: `FILES_KIT`, `FilesBench`, `HeldThing`, `HeldFile`.

## Hears and sends
Nothing. A drop goes to the newest receiver alone, and an event would go to everyone.

## Data it owns
None. It owns three failures, with their words: `FILE_NOT_READ`, `FOLDER_NOT_TAKEN`, `NO_FILE_DROPPED`.

## Switches
None: without files there are no books.

## How to extend it
**Files from other apps** (W1-46): `Delivery.way` has the names. Such a file can arrive before anybody receives, so the
body keeps it for the first receiver; that promise joins the kit with the code.

**The Android body** (W1-53). Until then the web body serves in the web view there. A real one adds what a web view does not
hear of: a file that another app shares or opens with ours. Its test runs `FILES_KIT` on a bench like the one in
`tests/e2e/pages/files/page.ts`. The recipe is `docs/EXTENDING.md`, "A device".

**A new promise of the kit** goes into `test/pick-checks.ts` or `test/drop-checks.ts`, with a body in `test/broken-bodies.ts`
that breaks it. Older broken bodies that break it too name it in their `breaks`; `kit.test.ts` shows which.

**A new reason to refuse** is a code in `ERROR_CODES`, its two texts in every word file, its case in `read-drop.ts` with a
line in `read-drop.test.ts`, and `pnpm generate`.

**A frame** alone hears a drag over it: a file dropped there is lost, a link opens. Whoever puts one on a screen has to pass
on the four events of a drag, as `passOnDrags` of `engine.pages` does.

## How to remove it
It cannot be removed. A body can: delete its file and its entry, and choose another one in the composition root.
