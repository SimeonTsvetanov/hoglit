# feature.companion

## What it is for
The hedgehog in its boat, with its name and all that was read; its growth trail, a tap on the level away; and its room, where
every thing stands for something real: the calendar for the month, the bookcase for the shelf. It is the accent of the app: large
on the water of the shelf, whose title is its name, and on top of the menu, with its level and how much of the day's goal is read. In the first run it says hello and gets its
name (`ui/first-hello.tsx`). All of it is worked out from what was recorded.

## Its door
`app/src/features/companion/index.ts`: `featureCompanion`, the manifest. The screens `companion.home`, `companion.room` and
`main.growth`; what others show of it is under `shelf.companion`, `menu.companion` and `stats.companion`, the boat of the months,
`first-run.name` and `first-run.picture`.

## Hears and sends
Hears `session.ended` and `book.finished`: whatever is drawn reads anew. Sends `companion.renamed` when a name was kept, also
the first one, and not when it is the same as before.

## Data it owns
None: `companionName` and `dailyGoal` are kinds of `core.companion`, and this module writes them. It reads all sessions, facts, books,
editions and places, and the `earlierGrowth`.

## Switches
Free. Switch: release. When it is off, the reader notices: no hedgehog anywhere; reading is unchanged.

## How to extend it
- **Another number on the screen:** a line in `shown-numbers.ts`, its label in both files of `words/`. The number itself comes
  from `core.metrics`. A number that is 0, or repeats the one before it, is left out.
- **A drawing of an age:** its file in `pictures/`, drawn on the same sheet as the others, and its line in `drawing.ts`. It has to
  fit the pattern of the part "hedgehog" in `app/vite.config.ts`; the young one comes with the shelf.
- **Where the hedgehog sits:** `ui/hedgehog-scene.css`. Its box has the measures of the drawing, and the wave of the water covers
  only the hull. Words stand above the box or below the wave, never beside it.
- **The day, its goal and the mood:** `today.ts`; the rule itself is `moodOf` of `core.companion`. The goal is chosen in Settings
  (`ui/goal-section.tsx`). **A mood:** its three drawings in `pictures/`, their lines in `drawing.ts`, its words in `ui/day-bar.tsx`.
- **A thing in the room:** its place and its light in `room/places.ts`, its drawing in `room/pictures/`, its words in `room/ui/describe.tsx`, its
  button in `room/ui/spots.tsx`. **A book there leads somewhere else:** `room/ui/use-ways.ts`; a way without its screen shows no button.
- **The growth trail:** `trail/`. `trail-steps.ts` says what there is about each level, `trail-line.ts` and `trail-row.css` how it winds.
- **What the next level needs, in words:** `next-step.ts`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`; the stored name stays. What else goes: `docs/STACK.md`, "The removal test".
