# feature.search

## What it is for
Finds words in the open book, also without a connection. Each place is shown with what stands around it, under its chapter, and
leads to its page, where all of them are marked. Searching the shelf is the work of `feature.library`.

## Its door
`app/src/features/search/index.ts`.
- `featureSearch`: the manifest.

## Hears and sends
Nothing. It reads the open book from `shell.reading`: its chapters through `readText`, its page through `goTo` and `mark`.

## Data it owns
None. What was typed and found is kept until the book closes, so that the list is as it was when the reader comes back to it.

## Switches
Free. Switch: release. When it is off, the reader notices: No search inside a book.

## How to extend it
**What counts as found** is the rule of `prepareTextSearch` in `core.text`, and what is left out when comparing that of `foldText`
beside it. **What a place shows** is a field of `FoundLine` in `describe-found.ts`. **The colour on the page** is the tone `found` in
`core.library`, `highlight-colours.ts`.

**How fast.** Preparing 135,000 letters takes 30 ms and an answer 2 ms (Node 22, 2026-12-25). So each chapter is prepared once, and the
places of the first chapters are there while the last ones are still being read.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
