# feature.library

## What it is for
The shelf: the screen under all others, with the reader's books. This first slice shows that there are none yet.

## Its door
`app/src/features/library/index.ts`: `featureLibrary`, the manifest. Nobody else needs more: the shell finds the screen
there, under the slot `main.shelf`.

## Hears and sends
Nothing yet. It will hear `book.added`, `position.changed` and `book.finished`, and send `book.removed`.

## Data it owns
None yet. The books will be records of `core.library`.

## Switches
None: a reader who cannot reach the books cannot read. It is free.

## How to extend it
**A text:** its key in both files of `words/`, then `say("…")` in the component. **A style:** in the `.css` beside the
component, with the values of the look. **Another screen:** a component in `ui/` with `Screen` around it, and one line under
`slots`; its name says its layer, `main.` or `sheet.`. The button to Settings is here only until the hedgehog's page has it.

## How to remove it
It cannot be removed: `main.shelf` is the home screen of `shell.layers` (`HOME_SCREENS`), below everything else.
