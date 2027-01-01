# engine.office

## What it is for
Opens DOCX, DOC, ODT and RTF, the documents of Word, LibreOffice and Google Docs: their headings as chapters, their lists, tables, notes and
pictures. What all written texts share, from the cut into chapters to the contents, is in `engine.books`.

**It keeps what a look means, and not the look:** bold, slanted, in the middle, a quotation. Letters, sizes, colours and margins were made
for a sheet of paper, and a reader has settings of their own. So `office-styles.ts` is the same for every document.
**Each format makes the same few things:** paragraphs with a `ParagraphLook` (`paragraphs.ts`) out of `Piece`s (`pieces.ts`), and notes
(`note-marks.ts`). A document without headings gets them where a line reads like one.

## Its door
`@app/engines/office`: `engineOffice`, the manifest. The registry finds the engine by the content of a file and gets a `BookOpener`, which
keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`, and then with `docx/read-docx.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the numbers of the chapters are in the records of every reader: whoever finds headings in another way moves the places in their
books.

## Switches
Free. Switch: release. When it is off, the reader notices: DOCX, DOC, ODT and RTF files do not open. The shelf stays and says why.

## How to extend it
- **An element of Word:** `docx/docx-runs.ts` for what stands in a line, `docx/docx-blocks.ts` for what stands between lines.
- **An element of LibreOffice:** `odt/odt-pieces.ts` and `odt/odt-blocks.ts` in the same way.
- **A word of RTF:** `rtf/apply-word.ts`, or `DESTINATIONS` in `rtf/rtf-state.ts` when it says where letters go.
- **A setting of an old Word:** its number in `doc/doc-settings.ts`, and what it means in `doc/doc-looks.ts`. Begin with `doc/read-doc.ts`.
- **Not shown:** drawings of Windows (EMF, WMF), charts, headers and footers, remarks, and the list of contents that Word has made.

## How to remove it
Delete this folder, its door `./office` in `packages/engines/package.json`, its two lines in `app/src/modules.ts` and its line in
`app/build/name-chunks.ts`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
