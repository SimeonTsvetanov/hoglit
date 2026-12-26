# core.lookup

## What it is for
Looking a word up: the records of the dictionaries and of the words, and the rules that no dictionary knows. Which form of a
word a dictionary could have, and how the list My words is ordered and written.

## Its door
`@app/core/lookup`, which is `index.ts`. `@app/core/lookup/kit`, for tests alone: `madeUpWord`.
- `DICTIONARY` with `Dictionary`: one that the reader has added. `SAVED_WORD` with `SavedWord`, and `KeptWord` as the storage gives it.
- `formsToTry`: the words under which a dictionary is asked, the word itself first.
- `sentenceAround`: the sentence in which a word stands, for the list.
- `wordsInOrder`: the list, the last word first. `writeWords`: all of them as a table (CSV).
- `coreLookup`: the manifest.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kinds `dictionary` and `savedWord` ([ADR 001](../../../../docs/adr/001-what-a-reader-keeps.md)). The first one is here and not in the
feature, because `shell.import` has to know which files a record names.

## Switches
None: a rule of the core is always there.

## How to extend it
**The endings of another language** are a list in `word-forms.ts` and its line in `endingsOf`.
**Another field** needs a storage step ([EXTENDING](../../../../docs/EXTENDING.md)).

## How to remove it
Delete this folder and its doors `./lookup` and `./lookup/kit` in `packages/core/package.json`. What else goes, and what stays:
`docs/STACK.md`, "The removal test".
