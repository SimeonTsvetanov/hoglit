# feature.converter

## What it is for
Converts a book into another format and repairs its pictures and cover for an e-ink reader, and makes one file of a recording or a file
for each chapter, with the same sound. Choose a file or a book of the shelf, say
what it should become, save the new file. The book on the shelf stays as it is, nothing is sent, and the new file does not join the shelf.

## Its door
`app/src/features/converter/index.ts`.
- `featureConverter`: the manifest, with the sheet `sheet.convert` (from the menu, or with a `bookId` from the sheet of a book).

## Hears and sends
Nothing.

## Data it owns
None.

## Switches
Three states, each one line:
- **free**, as now: no row for it in `packages/core/src/entitlements/tiers.ts`;
- **Pro**: the row `"feature.converter": "pro"` there; `pnpm test` then names the texts that call it free (`docs/EXTENDING.md`, "Free ⇄ Pro");
- **off**: `"feature.converter"` in `app/src/dormant.ts`. Its row in the menu and the one in the sheet of a book go by themselves.

When it is off, the reader notices: Only the original file can be saved out.

## How to extend it
`use-converting.ts` has the steps, `ui/` a file for each: `choose-book.tsx`, `ask-format.tsx`, `make-book.tsx`. `open-source.ts` opens a book,
`run-order.ts` converts it, `choice.ts` says what goes together. While it works, the hedgehog brings the new book: the slot `app.work` of
`shell.layers`. **A new format** needs its name and its note in `later-words/`: `docs/EXTENDING.md`, "A file for another reader".

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
