# engine.marks

## What it is for
Draws highlights, search hits and the spoken sentence behind the letters of a page. The browser is told which letters to colour
(CSS Custom Highlight API), so no element comes into the text of the book and no line moves. Which letters belong to a mark says
`engine.pages`, which keeps the marks through every new layout; what a mark means knows only the module that gave it.

## Its door
`@app/engines/marks`, which is `index.ts`.
- `createMarkPainter`: the `MarkPainter` of one document. `draw` takes all `DrawnMark`s at once, `findAt` says which one a finger hit.
- `styleOfMarks`: the styles that give each tone its colour. They go into the document of the page.
- `engineMarks`: the manifest.

## Hears and sends
Nothing.

## Data it owns
None.

## Switches
None: a page without marks costs nothing.

## How to extend it
**A new tone** is a new name in `markColours` of `PageDress` ([contract](../../../core/src/contracts/page-renderer.ts)); this module needs no
change. Only colours can be drawn like this, no icon and no line height. Firefox before 140 shows the text without colours.

## How to remove it
Delete this folder, its door `./marks` in `packages/engines/package.json` and its two lines in `app/src/modules.ts`.
What else goes, and what stays: `docs/STACK.md`, "The removal test".
