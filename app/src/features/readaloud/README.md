# feature.readaloud

## What it is for
Reads the open book aloud with a voice of the device. The sentence that is said is marked, the page turns when the voice leaves it,
and with the screen off it goes on. When the reader turns the page, the voice goes on from there. For a Bulgarian book six voices of our
own can be heard, fetched, chosen and removed.

## Its door
`app/src/features/readaloud/index.ts`. `featureReadaloud`: the manifest, with the row in the sheet behind the three dots
(`reader.row`), the buttons below the page (`reader.voice`) and the sheet `sheet.voice`.

## Hears and sends
Hears nothing. Sends `position.changed`, `chapter.ended` (when its end was heard, not jumped over) and `book.finished`, after the last sentence.

## Data it owns
None. It writes `place` and `readingVoice`, whose kinds are in the core
([every field, and why](../../../../docs/adr/001-what-a-reader-keeps.md)).

**Who writes what:** while the voice reads, `OpenBook.readAloud` lets the session and the place of the reader rest, and this module
writes both: a session of the mode `readaloud`, and the place every 10 seconds, at a pause and when the page goes out of sight.
**When the page turns:** no device says how long it needs for a sentence. `voice-pace.ts` learns it, so that a sentence that runs
over the page is followed in time.

## Switches
Free. Switch: release. When it is off, the reader notices: No read-aloud.

## How to extend it
- **Another button:** `ui/voice-bar.tsx`. **Another choice:** `ui/voice-sheet.tsx`, and `kept-voices.ts` when it has to be kept.
- **A button on the lock screen:** `shown-outside.ts`.

Files: `now-aloud.ts` the one book that is read now, `aloud.ts` everything beside the voice, `aloud-view.ts` what is drawn of it, `page-follower.ts` the page,
`spoken-marks.ts` its marks, `kept-voices.ts` the choices, `ui/add-voice.tsx` the way to the voices of the phone, `name-voices.ts` their names,
`bring-voices.ts` and `ui/own-voices.tsx` our own voices.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
