# engine.audiofile

## What it is for
Opens recordings: MP3, M4B/M4A, Opus, Vorbis, FLAC, WAV. It reads the title, the author, the cover, the length and the
chapters, and makes one book of sound files that belong together. It plays nothing: `engine.player` does.

## Its door
`@app/engines/audiofile`, which is `index.ts`.
- `engineAudiofile`: the manifest. The app finds the opener through it (`opens`), a `SoundOpener` of `core.contracts`.

## Hears and sends
Nothing.

## Data it owns
None. `shell.import` stores what it reads as the `recording` of an edition.

**Several files are one book** when they were chosen together and name the same album, or none of them names one. They are ordered
by disc and track, or by name when these are missing. Every file without chapters of its own is one chapter. A ZIP
of sound files is one book too. The book is one stored file: a short head and the files one after another (`bundle.ts`), so it
has one fingerprint. A ZIP becomes the same, unpacked, because a browser cannot play out of one.

**What is read.** Only tags and lengths, by `music-metadata`; the sound stays on the disk. The limits and their reasons:
[ADR 003](../../../../../docs/adr/003-where-the-files-of-books-lie.md), "The limits of a recording".

## Switches
Free. Switch: release. When it is off, the reader notices: Audio files do not open.

## How to extend it
**A sound format:** a row of `KINDS` in `sound-types.ts` ([recipe](../../../../../docs/EXTENDING.md)).

**Known gaps.** A ZIP whose first file is a picture is taken for a comic. A file with a copy lock (AAX) is not opened.

## How to remove it
Delete this folder, its door `./audiofile` in `packages/engines/package.json` and its two lines in `app/src/modules.ts`.
What else goes, and what stays: `docs/STACK.md`, "The removal test".
