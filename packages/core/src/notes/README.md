# core.notes

## What it is for
Bookmarks, highlights and notes: their record, their order, and the file that they go out in. All three are one kind, because a
highlight becomes a note as soon as something is written to it. The colours are in `core.library`, beside those of the page.

## Its door
`@app/core/notes`, which is `index.ts`. `@app/core/notes/kit`, for tests alone: `madeUpNote`, `placeAt`.
- `NOTE`: the kind, with its record `Note`, and `KeptNote` as the storage gives it.
- `notesOfBook`: the notes of one book in the order of its text. `markOf`: what the page has to draw of a note.
- `writeNotes`: all notes as one Markdown text, from `NotedBook`s and the `NotesWording` of the language.
- `coreNotes`: the manifest.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kind `note` ([ADR 001](../../../../docs/adr/001-what-a-reader-keeps.md)). It keeps the words themselves beside their place, so a note
can be read when its book has gone.

## Switches
None: a rule of the core is always there.

## How to extend it
**Another kind of note** is a word of `what` in `records.ts`; an older version of the app shows it as a note without colour.
**Another field** needs a storage step ([EXTENDING](../../../../docs/EXTENDING.md)).

## How to remove it
Delete this folder and its door `./notes` in `packages/core/package.json`. What else goes, and what stays:
`docs/STACK.md`, "The removal test".
