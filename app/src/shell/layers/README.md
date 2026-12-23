# shell.layers

## What it is for
Decides which screen lies over which. A feature asks for a layer and never learns where that is; Back takes the top one
away, and so does Escape when that screen has a Close; Close takes away the screen it stands on. The address names the
open screens, so a reload and a link show the same again.

## Its door
`app/src/shell/layers/index.ts`.
- For a feature: the types `Feature`, `ScreenName`, `PartProps`, `ChooseOpening`; `openScreen`, `closeScreen`, `useHasScreen`;
  `Screen`, the frame of every screen; `Part`, a part of another module; `FailureNote`, a failure in words.
- For `show-app.tsx`: `openFirstScreen`, `Layers`, `layersWords`. For tests: `listScreens`. `shellLayers`: the manifest.

From bottom to top: the home screens, then `companion`, `main`, `full`, `sheet`; within a layer the one opened last. On two
pages `companion` stands left, `main` and `sheet` right, and `full` takes both, but for the right one when a sheet is open.

## Hears and sends
Nothing. An open screen is no event: whoever draws asks `useOpenScreens`, inside this module.

## Data it owns
Nothing stored. The open screens stand in the address and in the state of the browser's history entries. Its failures:
`PART_NOT_SHOWN` and `APP_NOT_STARTED`, whose words `app/build/start-note.ts` writes into the page itself.

## Switches
None. When another module goes off, its open screens close.

## How to extend it
**A new screen** is one line under `slots` in the manifest of its feature: `"main.notes": () => import(…)`. Draw it with
`Screen`; `feature.library` is the smallest example. Hide its button while `useHasScreen` says no.
**A screen to begin with,** such as the first run: the slot `app.opening`, a function of the type `ChooseOpening`.
**A new home screen** is a word in `HOME_SCREENS` (`address.ts`), a **new layer** one in `SCREEN_LAYERS` (`feature.ts`); the
compiler then asks for its page in `PAGE_OF`. A **new slot on a screen** is a line in `ShellSlots`, drawn with `Part`.

Where things are: `history-entries.ts` the browser's history, `screen-history.ts` the list of open screens, `address.ts`
the functions for the app, `screen-list.ts` finds a screen in the slots, `current-screen.ts` tells a screen its name,
`lay-out-screens.ts` the pages, `use-part-component.ts` the loading, `use-screen-focus.ts` the keyboard, `ui/` the
drawing. `test/made-up-features.tsx` has a screen for each case of the browser tests (`tests/e2e/pages/layers`).

## How to remove it
It cannot be removed: every feature that shows something is drawn by it.
