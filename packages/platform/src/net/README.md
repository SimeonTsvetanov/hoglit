# platform.net

## What it is for
The only way from the app to a server. It asks a question or brings a file, waits for the answer with limits of time and size, tries again when that
can help, and says in words of the reader when it does not.

## Its door
`@app/platform/net`: `netPort` and `NetPort`; the manifest `platformNet`. `ask` takes a `NetQuestion` to our own server and returns a
`NetAnswer`; `look` reads an open list; `bring` takes a `FileQuestion` and returns the file; `bringsFromAnywhere` says whether that works
with a library that lets no page read its files. The bodies: `createWebNet` from `./net/web` for browsers; `createAndroidNet` from
`./net/android` brings files through Kotlin, over a `BringBridge`; `createLateNet` from `./net/late` loads one with the first question.
The kit, for tests: `NET_KIT` with `NetBench`, `MadeUpAnswer` and `SeenQuestion` from `./net/kit`.

## Hears and sends
Nothing. What a server says goes back to the one who asked.

## Data it owns
None. It does not log what it carries.

## Switches
None. Our own server is asked after the reader has signed in, a library when the reader takes a book from it. Until then this
module does nothing.

## How to extend it
**A new server:** its address goes into `connect-src` in `app/build/security-policy.ts`, and what it gets into the privacy page, in the same
commit. Without the first the browser refuses the question; without the second the page is not true. The Android app has a list of
its own for files: `isLibrary` in `BringPlugin.kt`.

## How to remove it
Delete this folder, its five doors `./net` in `packages/platform/package.json`, its two lines in `app/src/modules.ts`, the field `net` in
`app/src/start-app.ts` and in every root that gives it, its two codes in `packages/core/src/contracts/errors.ts`, and what needs it.
