# shell.panes

## What it is for
Decides whether the window holds one page or two, and where each stands. A screen is drawn once, for one page between
320 and 800 wide; this module makes that fit a phone, a tablet, an open Fold and a monitor (decision L15). Only a `full`
screen gets both pages at once, and divides them itself.

## Its door
`app/src/shell/panes/index.ts`: `usePages`, for `shell.layers` only; `Pages`, in CSS pixels from the left edge;
`useIsSwapped`, `swapPages` and, for the start, `readSides`: the two sides changed; `SWAPPED_PAGES`, the kind behind it, for the documents; the manifest `shellPanes`.

| Window | Pages |
|---|---|
| a hinge that runs down | one on each side of it |
| from 640 wide and 560 tall | two equal ones in the middle |
| anything else, or a hinge with less than 320 beside it | one; beside the hinge, not on it |

Which screen stands on which page is decided in `shell.layers`, from the layer of the screen.

## Hears and sends
Nothing. It asks `platform.window` for the shape and draws again when that changes.

## Data it owns
`swappedPages`, the kind `SWAPPED_PAGES`: whether the two sides are changed, one record for the whole app.

## Switches
None: every screen needs a page.

## How to extend it
**Another number or another rule** is a change to `divideIntoPages` alone. Its property tests say what has to stay true in
every window: no page overlaps another, lies on a hinge, leaves the window or is wider than 800.
**A third page** is not foreseen: `Pages` and `layOutScreens` of `shell.layers` know two sides, left and right.

## How to remove it
It cannot be removed: `shell.layers` has no page to draw on without it.
