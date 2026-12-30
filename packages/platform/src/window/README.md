# platform.window

## What it is for
Tells the app the shape of its window: the size, the hinge that divides it on a foldable, and whether the device is held
half open; and says when any of it changes. It decides nothing: how many pages that makes is the work of `shell.panes`.

## Its door
`@app/platform/window`: `windowPort` and `WindowPort` (`current`, `subscribe`, `openFullScreen`); `WindowShape` and `Hinge`, in
CSS pixels; `FullScreen`, the choice to hide the bars around the app; the manifest `platformWindow`.
Bodies: `createWebWindow` from `./window/web`, `createAndroidWindow` from `./window/android`. The kit, for tests: `WINDOW_KIT`, `WindowBench` from `./window/kit`.

## Hears and sends
Nothing. A change of the shape is no event: many come within a second while a window is dragged, and only the drawing
cares. Whoever draws subscribes.

## Data it owns
None. The shape is read again at every start; whether the bars are hidden is kept by the Android app, in no record.

## Switches
None: without a shape there are no pages to draw on.

## How to extend it
**A new body:** copy the shape of `web.ts` and return a `WindowPort`. Add its entry
`./window/<body>` to `package.json`, and name it in a composition root only. Its test runs the kit (example in
`test/kit.ts`) on a bench that can really reshape that device; `tests/e2e/pages/window` does it for the browser.

**A new promise of the kit** goes into `test/kit.ts`, together with a body in `test/broken-bodies.ts` that breaks it. Older
broken bodies that break it too name it in their `breaks`; `kit.test.ts` shows which.

**A new field of the shape** goes into `WindowShape` when something on the screen depends on it. The compiler then asks
every body for it, and the kit gets a shape in which only that field changed.

## How to remove it
It cannot be removed. A body can: delete its file and its entry, and choose another one in the composition root.
