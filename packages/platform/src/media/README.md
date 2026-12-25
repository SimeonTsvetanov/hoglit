# platform.media

## What it is for
Shows what plays outside of the app: on the lock screen, in the notifications, on a headset or a watch. It brings back what
is pressed there. It plays nothing itself: that is `engine.player`.

## Its door
`@app/platform/media`: `mediaPort` and `MediaPort` with its one call `begin`, which takes the `MediaCommands` and returns a
`MediaDisplay` (`show`, `tell`, `end`); `MediaTitle`, `MediaState`; the manifest `platformMedia`.
The bodies: `createWebMedia` from `./media/web`, `createAndroidMedia` with `MediaBridge` from `./media/android`. The kit, for tests: `MEDIA_KIT`, `MediaBench` from `./media/kit`.

## Hears and sends
Nothing. What is pressed comes back as a call of a command, because only the player that plays may act on it.

## Data it owns
None.

## Switches
None. A browser without the Media Session API shows nothing, and the sound plays all the same.

## How to extend it
**A new body,** such as that of an iPhone: copy the shape of `android.ts` and return a `MediaPort`. Add its entry
`./media/<body>` to `package.json`, and name it in a composition root only. Its test runs the kit on a bench that can look at
that device and press its buttons; `web.test.ts` does it for a made-up browser.

**A new button** is a field of `MediaCommands`. The compiler then asks every body and the player for it.

**Keeping the screen on** would be a port of its own in this folder. Nothing needs it yet: the voice goes on with the screen off.

## How to remove it
Delete this folder, `android/app/src/main/java/com/hoglit/app/sound`, its four doors `./media` in `packages/platform/package.json`, its two lines in `app/src/modules.ts`, the
field `media` in `app/src/start-app.ts` and in every root that gives it, and what `feature.player` does with it.
