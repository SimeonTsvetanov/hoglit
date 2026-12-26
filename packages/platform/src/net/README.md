# platform.net

## What it is for
The only way from the app to a server. It asks a question, waits for the answer with limits of time and size, tries again when that
can help, and says in words of the reader when it does not.

## Its door
`@app/platform/net`: `netPort` and `NetPort`, whose `ask` takes a `NetQuestion` and returns a `NetAnswer`; the manifest `platformNet`.
The body: `createWebNet` from `./net/web`, for browsers and for the Android app; `createLateNet` from `./net/late` loads it with the
first question. The kit, for tests: `NET_KIT` with `NetBench`, `MadeUpAnswer` and `SeenQuestion` from `./net/kit`.

## Hears and sends
Nothing. What a server says goes back to the one who asked.

## Data it owns
None. It does not log what it carries.

## Switches
None. Nobody asks a server before the reader has signed in, so until then this module does nothing.

## How to extend it
**A new server:** its address goes into `connect-src` in `app/build/security-policy.ts`, and what it gets into the privacy page, in the same
commit. Without the first the browser refuses the question; without the second the page is not true.
**A question without a body,** such as the list of a free library: give `NetQuestion` a second form and the kit a promise for it.

## How to remove it
Delete this folder, its four doors `./net` in `packages/platform/package.json`, its two lines in `app/src/modules.ts`, the field `net` in
`app/src/start-app.ts` and in every root that gives it, its two codes in `packages/core/src/contracts/errors.ts`, and what needs it.
