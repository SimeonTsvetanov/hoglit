# shell.layers

## What it is for
Decides which screen lies over which. A feature asks for a layer and never learns where that is. Back takes the top one away,
and so does Escape when that screen has a way out. The address names the open screens, so a link opens them, but no book:
which one a screen shows only the history of this tab knows. The second tap of a double tap presses nothing new.

## Its door
`app/src/shell/layers/index.ts`.
- For a feature: `openScreen`, `closeScreen`, `isScreenOpen`, `addBackStep` for a Back inside a screen and `dropBackStep` when it is not needed any more, `useHasScreen`, `useBookId`, `useBookOn` another screen, `useIsTop`; `useSpread`, `useHasTwoPages`, `useHasLeftHome`: how
  the window is divided; `bookPage`, where a cover opens; `Screen`, `Sheet` and `Alert`, the frames of a screen, a sheet and an alert (`isToRead` where nothing can be pressed, or no key could scroll it; `onBack` for a page inside a sheet); `CloseButton`, their one X, which only the screen on top shows; `usePassingNote`, for a note that stays a few seconds, fades by itself and goes at once with a touch anywhere else (`letNotePass` is the same without React), as `RemovedLine` does, "Removed" with "Undo"; `actsWithoutPointer`, whether the reader used keys or a screen reader last, for whom nothing passes or moves away; `useFrame`, for a screen that draws its own; `LONGEST_PAUSE_MS`, of a double tap; `Part`, a part of another
  module; `Step`, the frame of one step of several, and `StepDots`, its progress as dots; `claimHint` and its kind `HINT`, for what a reader sees once; `FIRST_RUN`, the kind with the `FirstRun`; `FirstRunSignInProps`, for the module that signs in on its first screen; `useInstallWay`, `askToInstall`: the way to the home screen; `startAnew`, after records were brought in; `FailureNote`; `RemovedLine`, "Removed" with "Undo" in the place of a line of a list; `showBar`, `useHasBar`, `useBookOverBar`, for the bar below the screens (`bar.ts`); `useMenuRows`, the rows of the menu with their texts; `listMenuSettings`, the settings that it shows too; the types `Feature`, `ScreenName`, `PartProps`, `ChooseOpening`, `HasBook`, `FindHeldBack`, `FirstRunStepProps`.
- For a feature that others add to: `SlotParts`, all parts of a slot (`PlainSlot`), one after the other; `useHasPart`: whether there is one. `Seeker`, in a line with the class `seeker-line`: the hedgehog that looks for something, with what it is `Seeking`; the slot `app.seeker` draws it from `SeekerProps`. `WorkScene`: the hedgehog brings a book while something is done to it (`WorkOnBook`); the slot `app.work` draws it from `WorkSceneProps`, and without one there is only what stands below. `Monocle`: the way into a picture, through the monocle of the hedgehog; the slot `app.monocle` draws it from `MonocleProps`, and without one the picture appears by itself. `FollowBook`: a part of `reader.opened`, which runs as long as a book is open. `FindToContinue`: a part of `app.to-continue`, which knows the book to go on with. `FollowWidget`: a part of `app.widget`, which says what the widget of a phone shows, as a `WidgetView` with a `WidgetDay` for each day ahead. `FollowReminder`: a part of `app.reminder`, which keeps the reminders of a phone true.
- For `show-app.tsx`: `openFirstScreen`, `Layers`, `layersWords`, `NewVersion`, `NO_NEW_VERSION`. For `main.web.ts`: `createAppVersions`, `VersionMessages`, `followInstall`. For `main.android.ts`: `followScreens`, `reopenScreens`, for a page that ends without its history, and `findToContinue`, for the button of the widget. For tests: `listScreens`, `needsBook`. `shellLayers`: the manifest.

From bottom to top: the home screens, `companion`, `main`, `full`, `sheet`, `alert`; within a layer the newest last. Each fills
the window, however wide; only a text gives its right half to a sheet. Where a hinge divides the window, `companion` stands left (`companion.home` by itself), `full` takes both, or the left one beside a sheet, the others right. An alert blocks all else.

## Hears and sends
Nothing. An open screen is no event: whoever draws asks `useOpenScreens`, inside this module.

## Data it owns
`hint`: what was shown once. `firstRun`: how far the first run is, which `feature.onboarding` writes and a backup carries. The state of a history entry has the books and never shows. Its failures: `PART_NOT_SHOWN`; `APP_NOT_STARTED`
and `PAGE_NOT_KEPT`, whose words `app/build/failure-words.ts` writes into pages.

## Switches
None. When another module goes off, its open screens close.

## How to extend it
**A new screen** is one line under `slots` in the manifest of its feature: `"main.notes": () => import(…)`. Draw it with
`Screen`, as `feature.settings` does. **Its row in the menu** is the field
`menu` there, with a place of `MENU_GROUPS` (`core.contracts`). **A new alert** is the same with `"alert.…"` and `Alert`, a sheet with `Sheet`. **A screen that shows a book**,
as all of the layer `full` do, is opened with `{ bookId }`, never by an address alone, reads it with `useBookId`, and guards the taps in the frame of the book (`double-tap.ts`). `app.has-book` says which exist, `app.held-back` which ended the app.
**The first screen** is the slot `app.opening`. **A home screen** is a word in `HOME_SCREENS` (`screen-list.ts`), a **layer** one
in `SCREEN_LAYERS` (`feature.ts`), a **slot on a screen** a line in `ShellSlots`, drawn with `Part` (as `shelf.news`; `app.bar`, the bar), a **shell note** a
component in `ui/` and a line in `shell-notes.tsx`. **A closed sheet** sinks: `leaving-sheet.ts`. Begin with `address.ts`. `test/` has made-up screens.

## How to remove it
It cannot be removed: every feature that shows something is drawn by it.
