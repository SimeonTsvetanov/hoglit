# feature.player

## What it is for
The listening screen: chapters, a line to drag, steps back and forward, speed, sleep timer, skipping of
pauses and a louder voice, on the lock screen too. It keeps
the place and tells `shell.recorder` what was heard. `engine.player` makes the sound. When the screen is closed the sound goes
on, and `feature.nowbar` shows it. A recording that is opened waits for the button, and leaving the screen neither starts nor stops anything; one that was never heard is closed, and without that module every one is.

## Its door
`app/src/features/player/index.ts`. `featurePlayer`: the manifest, with the screen `full.player`, which takes `bookId`, and the
sheets of chapters, speed, sleep and sound. Slot `player.button`: a round button beside the X, such as the ribbon of `feature.notes`.

## Hears and sends
Hears `book.removed`: the sound of that book ends. With `book.added` it is also what makes the list of a car anew. Sends `position.changed`, `chapter.ended` (when its end was heard, not jumped
over) and `book.finished`.

## Data it owns
None. It writes `place`, `playbackSpeed` and `recordingSound`, whose kinds are in the core
([every field, and why](../../../../docs/adr/001-what-a-reader-keeps.md)).

**The place** is kept every 10 seconds, at a pause, after a jump and when the page goes out of sight. After a break the recording
begins a little earlier (`go-back-a-little.ts`): 5 seconds after a minute, 15 after an hour, 30 after a day.
**What counts** is the clock while the sound plays, also with the screen off (`docs/SPEC.md` DEF-11). A pause of 5 minutes ends the
session, and so does the sleep timer (`shell.sound`).

## Switches
Free. Switch: release. When it is off, the reader notices: Audiobooks stay on the shelf but do not play.

## How to extend it
- **Something shown on the screen:** a file in `ui/`, which reads `useListeningView`. **A length for the sleep timer:** `SLEEP_MINUTES` of `shell.sound`.
- **Something in a car with Android Auto:** `car/follow-car.ts`, behind the slot `app.car`: which recordings there are, in which order, and what a wish does.
- **A button on the lock screen:** `shown-outside.ts`, and `platform.media` when the port does not know it.

Files: `now-listening.ts` the recording that this module has opened (that there is only one, `openSound` of `engine.player` keeps), `listening.ts` what the buttons do, `open-recording.ts`,
`go-back-a-little.ts`, `write-time.ts`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
