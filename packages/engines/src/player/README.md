# engine.player

## What it is for
Plays a recording as one timeline, however many files it is made of: play, pause, any second, the speed with the pitch kept.
It draws nothing and stores nothing: `feature.player` does, and shows on the lock screen what `platform.media` shows there.

## Its door
`@app/engines/player`.
- `openPlayer({ recording, file, startAt, speed, sound })`: a `Player` with `current`, `subscribe`, `play`, `pause`, `goTo`, `setSpeed`,
  `setSound`, `setVolume` and `close`. `PlayerState` says where it is and why it stopped. `SPEEDS`: the slowest and the fastest; `clampSpeed` keeps one between them.
- `RecordingSound`: whether pauses go by faster, and by how many decibels a quiet voice is lifted. `AS_RECORDED`: neither. `clampLouder` keeps a lift
  below `MOST_LOUDER_BY`.
- `timeChapters`, `findChapter`, `clampSecond`: the chapters of a `Recording` with their ends, and what lies where.
- `openSound`: the one recording that is open in the app (`OpenSound`), for its opener and for the bar; `replace` closes it.
- `enginePlayer`: the manifest.

## Hears and sends
Nothing. Whoever opened the player hears of every change with `subscribe`.

## Data it owns
None.

**One `<audio>`, and a sound graph only on wish** (Web Audio): only such an element is sure to go on while the screen is off. So
`sound-path.ts` is built at the first Play of a recording whose pauses are skipped or whose voice is made louder. The element gets one
part of the stored file after another, as an address of that piece of the file (`blob:`, `media-src` in the security policy):
the browser reads what it plays, and nothing lies in memory as a whole. Between two files there can be a short silence.

## Switches
None of its own: without `feature.player` nothing plays.

## How to extend it
- **An equalizer** is one more node in `sound-path.ts` and one more field of `RecordingSound`. What counts as a pause: `silence.ts`.
- **A sound format** needs nothing here when the browser plays it: `docs/EXTENDING.md`, "A sound format".

## How to remove it
Delete this folder, its door `./player` in `packages/engines/package.json` and its two lines in `app/src/modules.ts`, and
`feature.player` with it. What else goes, and what stays: `docs/STACK.md`, "The removal test".
