# feature.notes

## What it is for
Bookmarks, highlights in four colours, notes to them, all in one list, and the list as a file. It adds itself to the open book
through `shell.reading` and the slots `reader.*`, and to the player through `player.button`, so neither screen knows of it. Sending notes to other services by
itself is the work of `feature.noteexport`.

## Its door
`app/src/features/notes/index.ts`.
- `featureNotes`: the manifest.

## Hears and sends
Sends `note.changed`. A note that comes back with "Undo" is told as "edited": the statistics would count "added" a second time.

## Data it owns
The kind `note` of `core.notes`. `notes-store.ts` reads all of them once and is the only file that writes them.

## Switches
Free. Switch: release. When it is off, the reader notices: No highlights or notes; existing ones stay saved.

## How to extend it
**Something to do with the selected words** is a button in `ui/selection-bar.tsx`; there may be five at most. One piece of text has one highlight (`over-highlights.ts`): a colour for words that are highlighted takes the place of the old one, and "Remove" stands there in the place of "Share". "Translate" shows the words in Google Translate (`hand-over.ts`, `translateText` of `platform.files`): they leave the app with that press alone, and the privacy page says so. A module that has more
to say puts a part of its own into the slot `reader.selection`. **A colour** is a line of `HIGHLIGHT_COLOURS` in `core.library` and
its name in `words/`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
