# feature.nowbar

## What it is for
The small bar below the screens while a recording is open: its cover, title and chapter, the minutes that are left, Play or
Pause, a line for the place in the chapter. A tap on it opens the player. The button at its end stops the sound and puts the
bar away. It takes over when the player is closed.

## Its door
`app/src/features/nowbar/index.ts`: `featureNowbar`, the manifest. The shell finds the bar there, under the slot `app.bar`.

## Hears and sends
Nothing on the bus: `subscribe` of the open sound tells it of every change.

## Data it owns
None. What plays is `openSound` of `engine.player`, one for the whole app; `feature.player` opens it and does all the rest.

**Where it stands** is decided in `shell.layers` (`bar.ts`, `ui/bottom-bar.tsx`): below every screen that shows no book, and the
screen ends above it. It appears when the player asks for it with `showBar`. On two pages it stands below the right one
until the home screen with its own row comes (wave 4); `docs/SPEC.md` S-034 leaves it out there.
**A text that is opened pauses the sound.** It does not go on by itself afterwards: the bar has the button.

## Switches
Free. Switch: release. When it is off, the reader notices: No mini player; the player still works. Closing the player then stops
the sound, because nobody could reach it.

## How to extend it
**Something else in the bar:** in `ui/now-bar.tsx`, one line high and with room for it on a page 320 wide. What it shows of the
sound comes from `OpenSound` in `engine.player`, never from `feature.player`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
