# feature.companion

## What it is for
The hedgehog in its boat: its name, how far it has grown, and what the reader has read. Beside the title of the shelf it has
a button with its level. Everything is worked out from what was recorded. Gifts, the room and the growth trail come with wave 4.

## Its door
`app/src/features/companion/index.ts`: `featureCompanion`, the manifest. The shell finds the screen there, under the slot
`main.companion`, and the button under `shelf.companion`.

## Hears and sends
Hears `session.ended` and `book.finished`: whatever is drawn reads anew. Sends `companion.renamed` when a name was kept, also
the first one, and not when it is the same as before.

## Data it owns
None: the name is the kind `companionName` of `core.companion`, and this module writes it. It reads all sessions, facts, books,
editions and places, and the `earlierGrowth`.

## Switches
Free. Switch: release. When it is off, the reader notices: no hedgehog anywhere; reading is unchanged. The numbers that
`docs/ARCHITECTURE.md` §5 gives to Pro are not shown yet.

## How to extend it
- **Another number on the screen:** a line in `shown-numbers.ts`, its label in both files of `words/`. The number itself comes
  from `core.metrics`. A number that is 0, or repeats the one before it, is left out.
- **A drawing of an age:** its file in `pictures/`, drawn on the same sheet as the others, and its line in `drawing.ts`. It has to
  fit the pattern of the part "hedgehog" in `app/vite.config.ts`: it is kept when it is first needed; the young one comes with the shelf.
- **Where the hedgehog sits:** `ui/hedgehog-scene.css`. Its box has the measures of the drawing, and the wave of the water covers
  only the hull. Words stand above the box or below the wave, never beside it.
- **What the next level needs, in words:** `next-step.ts`. **Amounts in words:** `write-amount.ts`, until `shell.words` has them.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. The button on the shelf goes with it, and the name stays stored.
What else goes: `docs/STACK.md`, "The removal test".
