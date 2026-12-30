# platform.files

## What it is for
Lets files reach the app, and lets one out: the reader picks them in the file window of the system, drops them on the window, or sends them from
another app: "Share", where the service worker keeps them until a page is open, and "Open with". A file comes
with its name and can be read a part at a time. The module sends nothing by itself: only when a reader presses for it, `shareText` hands a few
words to an app of their choice and `translateText` shows them in Google Translate. It keeps nothing but a shared file, until it is on the shelf. What is in a file, and what becomes of it, is the work of `shell.import`.

## Its door
`@app/platform/files`: `filesPort` and `FilesPort` (`pick`, `receiveWith`, `handOver`: what was picked on one screen goes to the receiver on another; `save`, an `OutgoingFile` where the reader wants it; `shareText` and `translateText`, a few words to another app or to Google Translate); `GivenFile`, `Delivery`, `RefusedItem` and
`FileReceiver`; `giveFile`: a `File` in the memory as a `GivenFile`; the manifest `platformFiles`.
`FilesPort.folder`: the `BookFolder` of the Android app, whose files keep their `place`; `FoundFiles`: what is new in it.
`createWebFiles` from `./files/web`, `createAndroidFiles` with `FilesBridge`, `FolderBridge`, `PickBridge` and `SaveBridge`, and `openPlace`, from `./files/android`; `SharedPlace`: where the service worker puts a shared file. For tests, from `./files/kit`: `FILES_KIT`, `FilesBench`, `HeldThing`, `HeldFile`.

## Hears and sends
Nothing. A drop goes to the newest receiver alone, and an event would go to everyone.

## Data it owns
None. It owns four failures, with their words: `FILE_NOT_READ`, `FILE_NOT_SAVED`, `FOLDER_NOT_TAKEN`, `NO_FILE_DROPPED`.

## Switches
None: without files there are no books.

## How to extend it
**Files from other apps.** The browser posts a shared file to the address in the manifest of the app; the worker puts it into a
store, and `web-shared.ts` delivers it at the next start, at most three times, until `Delivery.done` is called.
**Another kind of file** that the app opens is two entries in `app/public/manifest.webmanifest`.
**On Android** another app hands its file to `FilesPlugin.kt`, which tells `android-handed-over.ts`. Books are picked in the window of the phone (`android-pick.ts`): one on the phone that Android lets us read for good keeps its `place` and is never copied, one from a cloud is fetched once. Another kind of file is a
line in both filters of `AndroidManifest.xml` too. `FolderPlugin.kt` tells `android-folder.ts` what lies in the folder for books; `SavePlugin.kt` writes for `android-save.ts`, piece by piece, and lends a picture for sharing out of the cache. Whatever else a page does is in `page-files.ts`, and the kit runs there.
**A new promise of the kit** goes into `test/pick-checks.ts` or `test/drop-checks.ts`, with a body in `test/broken-bodies.ts`
that breaks it. Older broken bodies that break it too name it in their `breaks`; `kit.test.ts` shows which.
**A new reason to refuse** is a code in `ERROR_CODES`, its two texts in every word file, its case in `read-drop.ts` with a
line in `read-drop.test.ts`, and `pnpm generate`.
**A frame** alone hears a drag over it: a file dropped there is lost, a link opens. Whoever puts one on a screen has to pass
on the four events of a drag, as `passOnDrags` of `engine.pages` does.

## How to remove it
It cannot be removed. A body can: delete its file and its entry, and choose another one in the composition root.
