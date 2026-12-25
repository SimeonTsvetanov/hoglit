# core.companion

## What it is for
How far the hedgehog has grown: from the sessions to steps, one for a day with twenty minutes, and from those to one of 100
levels, the stars after them and one of six ages. It shows nothing and does not decide what counts as reading. Gifts, finds from
the sea and the earned currency are not here yet.

## Its door
`@app/core/companion`, which is `index.ts`. `coreCompanion`: the manifest.
- `growthOf`: the `Growth` that sessions have earned, on top of an earlier one: units, in tenths, and days with a book. Of each
  session it needs only the `ActiveTime`. `NO_GROWTH`: the earlier growth of a reader who has never deleted anything.
- `stepsOf`: the growth in whole steps; `unitsOf`: in units, 30 for a step. `stepsIn`: the steps of some sessions alone. `STEP_MINUTES`: 20.
- `levelOf`: 1 to 100. `starsOf`: 0 until the first one after level 100. `wayToNext`: what is missing for the next of them, the share that is
  done, and the steps of the way. `minutesToEarn`: the minutes of today that earn it, if they can; `daysToEarn`: the days with a step.
- `moodOf`: the `Mood` it is in, from what was read `Lately`: proud, lively, hungry or asleep. `USUAL_GOAL`, `GOALS`: the goal of a day.
- `ageOf`: the `Age` at a level; `AGES`: all six. For the trail `unitsToLevel`, `daysOfLevels`, `LAST_LEVEL`. The kinds below, each
  with its one id: `COMPANION_NAME`, `COMPANION_NAME_ID`, `DAILY_GOAL`, `DAILY_GOAL_ID`, `EARLIER_GROWTH`, `EARLIER_GROWTH_ID`.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kinds `companionName` and `dailyGoal`: the name, and the minutes a day, that the reader has chosen; `feature.companion` writes both. The kind `earlierGrowth` ([its fields](../../../../docs/adr/001-what-a-reader-keeps.md)): the `Growth` of deleted sessions.
`shell.recorder` writes it, in the step that deletes them. Who reads on that day begins the day again and can earn its units a
second time; preventing it would mean to store the day.

## Switches
None: a rule of the core is always there.

## How to extend it
- **Another number about the growth:** `growthOf(sessions, earlier)`, with all stored sessions at once, each once; `earlier` is the
  stored `EARLIER_GROWTH`, or `NO_GROWTH`. Whoever forgets it lets the level fall after a deletion.
- **Another curve:** the table in `levels.ts`, with the numbers in the tests. No level may ask for more than now, or a reader's level
  falls. **Another rule for a day:** `units.ts`; the days before it keep the older one, as those up to 2026-12-25 do.
- **An age:** its row in `ages.ts`.
- **What a level gives, or a find:** a file of its own here, in wave 4. The level alone decides the gift, `days` alone the find.

## How to remove it
Not alone: `shell.recorder` keeps the growth with it, `edge.profile` names it in its needs, and `core.metrics` and
`feature.companion` use it. Its storage steps stay for ever.
