# core.companion

## What it is for
How far the hedgehog has grown: from the sessions to steps, one for a day with twenty minutes, and from those to one of 100
levels, the stars after them, one of six ages, the gift of each level and the find of each step. It shows nothing and does not decide
what counts as reading. The earned currency is not here yet.

## Its door
`@app/core/companion`, which is `index.ts`. `coreCompanion`: the manifest.
- `growthOf`: the `Growth` that sessions have earned, on top of an earlier one: units, in tenths, and days with a book. Of each
  session it needs only the `ActiveTime`. `NO_GROWTH`: the earlier growth of a reader who has never deleted anything. `joinGrowth`: two earlier growths and the sessions that a backup brings back (`GrowthToJoin`), without counting any twice; `EarlierGrowth` names what is in it.
- `stepsOf`: the growth in whole steps; `unitsOf`: in units, 30 for a step. `stepsIn`: the steps of some sessions alone. `STEP_MINUTES`: 20.
- `levelOf`: 1 to 100. `starsOf`: 0 until the first one after level 100. `wayToNext`: what is missing for the next of them, the share that is
  done, and the steps of the way. `minutesToEarn`: the minutes of today that earn it, if they can; `daysToEarn`: the days with a step.
- `moodOf`: the `Mood` it is in, from what was read `Lately`: proud, lively, hungry, asleep or curled up. `USUAL_GOAL`, `GOALS`: the goal of a day.
- `FINDS`: every `FindCode` by its `FindRarity`. `findsBetween`: what some steps brought; `rarityOfStep`, `stepsUntil` the next rare one, `STEPS_BETWEEN` them. `CLOTHES`: every `ClothesCode` and its `WearPlace`, one of `WEAR_PLACES`. `clothesOf`: what so many finished books brought; `isClothesCode`. `VISITORS`: every `VisitorCode`, one with every fifth step (`STEPS_BETWEEN_VISITORS`); `visitorNow` who is here, `visitorsUpTo` who was, `stepsUntilVisitor` the next.
- `ageOf`: the `Age` at a level; `AGES`: all six. For the trail `unitsToLevel`, `daysOfLevels`, `LAST_LEVEL`.
- `GIFTS`: every `GiftCode` with its `Holding`: it stands, hangs or is a garland (`holdingOf`). `giftOfLevel`, `giftsUpTo`, `levelOfGift`; `isGiftCode`
  knows an older or newer code. `ROOM_THING`: the kind `RoomThing`, a gift that was unwrapped, and its place. The other kinds below, each
  with its one id: `COMPANION_NAME`, `COMPANION_NAME_ID`, `DAILY_GOAL`, `DAILY_GOAL_ID`, `EARLIER_GROWTH`, `EARLIER_GROWTH_ID`, `OPENED_FINDS`, `OPENED_FINDS_ID`, and `OUTFIT`, `OUTFIT_ID`: an `Outfit`, in which `WEARS_NOTHING` stands for a bare place.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kinds `companionName` and `dailyGoal`: the name, and the minutes a day, that the reader has chosen, `roomThing`, `openedFinds` and `outfit`; `feature.companion` writes them. The kind `earlierGrowth` ([its fields](../../../../docs/adr/001-what-a-reader-keeps.md)): the `Growth` of deleted sessions. `shell.recorder` writes it, in the step that deletes them.

## Switches
None: a rule of the core is always there.

## How to extend it
- **Another number about the growth:** `growthOf(sessions, earlier)`, with all stored sessions at once, each once; `earlier` is the
  stored `EARLIER_GROWTH`, or `NO_GROWTH`. Whoever forgets it lets the level fall after a deletion.
- **Another curve:** the table in `levels.ts`, with the numbers in the tests. No level may ask for more than now, or a reader's level
  falls. **Another rule for a day:** `units.ts`; the days before it keep the older one, as those up to 2026-12-25 do.
- **An age:** its row in `ages.ts`; it may begin earlier than now, never later. **A gift:** a row at the end of `gifts.ts`, `released-gifts.json` with it, its drawing and name as the card of `feature.companion` says. **Clothes:** likewise, `clothes.ts` with `released-clothes.json`. **More finds or guests:** a list of their own beside `FINDS` or `VISITORS`, which never change.

## How to remove it
Not alone: `shell.recorder` keeps the growth with it, `edge.profile` names it in its needs, and `core.metrics` and
`feature.companion` use it. Its storage steps stay for ever.
