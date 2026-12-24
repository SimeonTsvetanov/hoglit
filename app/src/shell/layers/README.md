# shell.layers

## What it is for
Decides which screen lies over which. A feature asks for a layer and never learns where that is. Back takes the top one
away, and so does Escape when that screen has a way out. The address names the open screens, so a link opens them, but no book:
which one a screen shows only the history of this tab knows. The second tap of a double tap never presses what has just appeared.

## Its door
`app/src/shell/layers/index.ts`.
- For a feature: `openScreen`, `closeScreen`, `useHasScreen`, `useBookId`; `Screen`, the frame of a screen, and `Alert`, that
  of an alert; `Part`, a part of another module; `FailureNote`, a failure in words; the types `Feature`, `ScreenName`,
  `PartProps`, `ChooseOpening`, `HasBook`.
- For `show-app.tsx`: `openFirstScreen`, `Layers`, `layersWords`, `NewVersion`, `NO_NEW_VERSION`. For `main.web.ts`:
  `createAppVersions`, `VersionMessages`. For tests: `listScreens`. `shellLayers`: the manifest.

From bottom to top: the home screens, `companion`, `main`, `full`, `sheet`, `alert`; within a layer the newest last. On two
pages `companion` stands left, `full` takes both, or the left one beside a sheet, the others right. An alert blocks all else.

## Hears and sends
Nothing. An open screen is no event: whoever draws asks `useOpenScreens`, inside this module.

## Data it owns
Nothing stored. The address of a history entry names the screens, its state has their books and never shows. Its failures:
`PART_NOT_SHOWN`; `APP_NOT_STARTED` and `PAGE_NOT_KEPT`, whose words `app/build/failure-words.ts` writes into pages.

## Switches
None. When another module goes off, its open screens close.

## How to extend it
**A new screen** is one line under `slots` in the manifest of its feature: `"main.notes": () => import(…)`. Draw it with
`Screen`; `feature.settings` is the smallest example. **A new alert** is the same with `"alert.…"` and `Alert`. **A screen that shows a
book**, as all of the layer `full` do, is opened with `{ bookId }`, never by an address alone. It reads the id with
`useBookId` and guards the taps inside the frame of the book (`double-tap.ts`). `app.has-book` says which books exist.
**The first screen** is the slot `app.opening`. **A home screen** is a word in `HOME_SCREENS` (`screen-list.ts`), a
**layer** one in `SCREEN_LAYERS` (`feature.ts`). A **slot on a screen** is a line in `ShellSlots`, drawn with `Part`; a
**shell note** a component in `ui/` and a line in `shell-notes.tsx`. Begin with `address.ts`. `test/` has made-up screens.

## How to remove it
It cannot be removed: every feature that shows something is drawn by it.
