# shell.sound

## What it is for
What the player and the voice that reads aloud share: the choices of speed and of the sleep timer, the sessions of what is
heard, and the place that is kept while it goes on. It makes no sound itself.

## Its door
`app/src/shell/sound/index.ts`.
- `SpeedChoices`, `SleepChoices`, `ChoiceRow`, `SoundQuestion`: the parts of a sheet. `writeSpeed` writes a speed as the buttons do.
- `placeInRecording`: the place of a second in its chapter, to be kept. `writeClock` writes a second as a clock does.
- `SleepTimer`, `countSleep`, `secondsToSleep`: how the timer counts. `volumeBefore`: how the sound fades out before its end.
- `SoundRecorder`: tells `shell.recorder` what is heard, and ends the session after a pause of 5 minutes.
- `createPlaceKeeper(context, { editionId, onKept })`: keeps one place after the other, never two at once.
- `soundWords`: its texts. A feature that draws one of the parts names them under `sharedWords` in its manifest.
- `shellSound`: the manifest.

## Hears and sends
Nothing itself. `createPlaceKeeper` sends `position.changed` in the name of the feature whose context it gets.

## Data it owns
None. It writes `place`, whose kind is in the core.

## Switches
None: it does nothing unless a feature uses it.

## How to extend it
**A length for the sleep timer:** `SLEEP_MINUTES` in `sleep-timer.ts`. **A speed that one tap chooses:** `speed-choices.tsx`.

## How to remove it
Only with `feature.player` and `feature.readaloud`: then this folder and its two lines in `app/src/modules.ts`.
