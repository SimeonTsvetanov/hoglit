# engine.pdf

## What it is for
Opens PDF files with pdf.js, page by page as they were printed, also old scans. A page is a chapter: its picture is drawn when it is
shown, and its letters, when it has any, are the text for the search, for the voice that reads aloud and for the statistics. Showing
the pages is the work of `engine.fixed`.

## Its door
`@app/engines/pdf`: `enginePdf`, the manifest. The registry finds the engine by the first kilobyte of a file and gets a `BookOpener`,
which keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the text of a page, which `page-text.ts` finds, is counted in the records of every reader: another text moves their places.

## Switches
Free. Switch: release. When it is off, the reader notices: PDF files do not open. The shelf stays and says why.

## How to extend it
- **Another detail of the file:** `describe-pdf.ts`.
- **A new version of pdf.js:** its worker, decoders and letters come out of the package by themselves (`app/build/pdf-helpers.ts`). The
  browser tests in `tests/e2e/pages/pdf` say whether an old scan is still drawn without WebAssembly.
- **What it does not do yet:** a password, links on a page, words that can be held, and the text of a page in the letters of the reader.

## How to remove it
Delete this folder, its door `./pdf` and `pdfjs-dist` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, its line
in `app/build/name-chunks.ts` and `tests/e2e/pages/pdf`. `app/build/pdf-helpers.ts` then adds nothing. What else goes, and what stays:
`docs/STACK.md`, "The removal test".
