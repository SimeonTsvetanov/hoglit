# engine.player

## What it is for
Plays a recording as one timeline, however many files it is made of: play, pause, any second, the speed with the pitch kept.
It draws nothing and stores nothing: `feature.player` does, and shows on the lock screen what `platform.media` shows there.

## Its door
`@app/engines/player`.
- `openPlayer({ recording, file, startAt, speed })`: a `Player` with `current`, `subscribe`, `play`, `pause`, `goTo`, `setSpeed`,
  `setVolume` and `close`. `PlayerState` says where it is and why it stopped. `SPEEDS`: the slowest and the fastest; `clampSpeed` keeps one between them.
- `timeChapters`, `findChapter`, `clampSecond`: the chapters of a `Recording` with their ends, and what lies where.
- `openSound`: the one recording that is open in the app (`OpenSound`), for its opener and for the bar; `replace` closes it.
- `enginePlayer`: the manifest.

## Hears and sends
Nothing. Whoever opened the player hears of every change with `subscribe`.

## Data it owns
None.

**One `<audio>` and no sound graph** (Web Audio): only such an element is sure to go on while the screen is off. It gets one
part of the stored file after another, as an address of that piece of the file (`blob:`, `media-src` in the security policy):
the browser reads what it plays, and nothing lies in memory as a whole. Between two files there can be a short silence.

## Switches
None of its own: without `feature.player` nothing plays.

## How to extend it
- **Skipping silence, a louder voice, an equalizer** need a sound graph beside the element. Try first on a phone whether the sound
  still goes on with the screen off.
- **A sound format** needs nothing here when the browser plays it: `docs/EXTENDING.md`, "A sound format".

## How to remove it
Delete this folder, its door `./player` in `packages/engines/package.json` and its two lines in `app/src/modules.ts`, and
`feature.player` with it. What else goes, and what stays: `docs/STACK.md`, "The removal test".
