# feature.lookup

## What it is for
Explains a word that is selected in a book, without a connection, and keeps every word that was found in the list My words. The
dictionaries are ours (English) and those that the reader adds from files. Selecting on the page is the work of `feature.notes`.

## Its door
`app/src/features/lookup/index.ts`.
- `featureLookup`: the manifest. Its parts stand in the slots `reader.word`, `sheet.word` and `notes.words`, and in Settings.
- `loadEnglish`: the dictionary that comes with the app, for the test of that file.

## Hears and sends
Nothing.

## Data it owns
`dictionary` (one for each, beside its file) and `savedWord`, both described in `core.lookup`. A word that is looked up twice in a
book is there once, with its latest sentence.

## Switches
Free. Switch: release. When it is off, the reader notices: No Dictionary button, and no tab My words. What is kept stays.

## How to extend it
- **Another form of dictionary** belongs into `engine.dictionary`.
- **Another dictionary of ours**: its file in `app/public/dictionaries/` with its licence as `<name>.licence.txt`, which the build puts
  among the licences, and a way to it as in `english.ts` and `ui/get-dictionary.tsx`.
- **What is kept of a word** is a new storage step for `savedWord`; `use-lookup.ts` fills it in.

Files: `dictionaries.ts` which there are, `look-up.ts` the question, `saved-words.ts` the list, `use-lookup.ts` both on the screen.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
