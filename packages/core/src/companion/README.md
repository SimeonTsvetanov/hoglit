# core.companion

## What it is for
How far the hedgehog has grown: from the sessions to growth units, and from those to one of 100 levels, the stars after them
and one of six ages. It shows nothing and does not decide what counts as reading. Gifts, finds from the
sea and the earned currency are not here yet: they come with wave 4, the first that shows them.

## Its door
`@app/core/companion`, which is `index.ts`. `coreCompanion`: the manifest.
- `growthOf`: the `Growth` that sessions have earned, on top of an earlier one: units, in tenths, and days with a book. Of each
  session it needs only the `ActiveTime`. `NO_GROWTH`: the earlier growth of a reader who has never deleted anything.
- `unitsOf`: the growth in units. `levelOf`: 1 to 100. `starsOf`: 0 until the first one after level 100.
- `wayToNext`: the units that are missing for the next level or star, and the share that is done. `minutesToEarn`: the minutes
  of today that earn them; `halfHoursToEarn`: the days with half an hour each.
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
- **Another curve:** the rows in `units.ts` or the table in `levels.ts`, with the numbers in the tests. A reader's level could then
  fall. Two devices that are joined can lose units too. So wave 4 stores the highest level ever reached and shows that one.
- **An age:** its row in `ages.ts`.
- **What a level gives, or a find:** a file of its own here, in wave 4. The level alone decides the gift, `days` alone the find.

## How to remove it
Not alone: `shell.recorder` keeps the growth with it, `edge.profile` names it in its needs, and `core.metrics` and
`feature.companion` use it. Its storage steps stay for ever.
