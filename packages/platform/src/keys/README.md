# platform.keys

## What it is for
Turns a page with a key: the arrows, Space, Page Up and Page Down of a keyboard, and a Bluetooth page turner that sends one of
them; in the Android app the volume keys too (`volume`), apart from the others. It says only which way: what a turn does is the work of `feature.reader`.

## Its door
`@app/platform/keys`: `keysPort` and `KeysPort` (`listen`, `volume`); `TurnKey`; the manifest `platformKeys`.
The bodies: `createWebKeys` from `./keys/web`, `createAndroidKeys` with `KeysBridge` from `./keys/android`. The kit, for tests: `KEYS_KIT`, `KeysBench` from `./keys/kit`.

## Hears and sends
Nothing. A press is no event: only the screen that is in front may answer it, and it listens for as long as it is.

## Data it owns
None.

## Switches
None. Nobody who does not listen is told anything, and the keys then do what they always do.

## How to extend it
**Another key of a browser** is a line in `WAYS` of `web.ts`. What has the focus and answers keys itself stands below it.
**A new body:** a file beside `web.ts` that returns a `KeysPort`, its entry `./keys/<body>` in `package.json`, and its line in a
composition root only. Its test runs the kit on a bench that can press the keys of that device; `android.test.ts` is one.
**The volume keys** are taken by `KeysPlugin.kt`: only while somebody listens to `volume`, and not while a sound plays. When the
reader wants them for the volume, `feature.reader` does not listen.

## How to remove it
Take its line out of `app/src/modules.ts`, its port out of `app/src/start-app.ts` and the roots, and `use-turn-keys.ts` out of
`feature.reader`. Pages then turn by a tap, a swipe and the two buttons in the bars.
