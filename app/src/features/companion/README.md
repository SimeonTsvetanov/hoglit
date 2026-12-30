# feature.companion

## What it is for
The hedgehog in its boat, with its name and all that was read; its growth trail, a tap on the level away; and its room, the first cabin of a ship that grows with the level, where
every thing stands for something real, the calendar for the month, the bookcase for the shelf, and where the reader puts the gifts of the levels and the rewards; the finds that the boat brings from the sea; its clothes, one with every finished book; the guests at its window; the window in which it brings a new book, with a rope or a rod; and it opens every book that is taken off the shelf, brings every recording to its player with its headphones on, and puts them back, held up high when they are finished, or carries them out of sight when they are removed; and it celebrates the goal of the day and every new level. It is the accent of the app: large
on the water of the shelf, whose title is its name, and on top of the menu, with its level and how much of the day's goal is read. In the first run it says hello and gets its
name (`ui/first-hello.tsx`). All of it is worked out from what was recorded.

## Its door
`app/src/features/companion/index.ts`: `featureCompanion`, the manifest. The screens `companion.home`, `companion.room`, `main.tour` (the finished ship to look at: `tour/`, with a storage that forgets), `companion.finds`,
`sheet.finds`, `sheet.guests`, `sheet.wardrobe`, `main.growth` and `alert.bringing`; for others `shelf.companion`, `shelf.bringing`, `menu.companion`, `stats.companion`, `first-run.name`, `first-run.picture` and `app.work`.

## Hears and sends
Hears `session.ended`, `book.finished` and `reward.earned`: whatever is drawn reads anew, and `book.finished` also for the moment in which the book is put back. Sends `companion.renamed` when a name was kept, also the first one, and not when it is the same as before.

## Data it owns
None: `companionName`, `dailyGoal`, `roomThing`, `openedFinds`, `outfit`, `voyage` and `cabinColours` are kinds of `core.companion`, and this module writes them. It reads all sessions, facts, books,
editions and places, and the `earlierGrowth`.

## Switches
Free. Switch: release. When it is off, the reader notices: no hedgehog anywhere; reading is unchanged.

## How to extend it
- **Another number on the screen:** a line in `shown-numbers.ts`, its label in both files of `words/`. The number itself comes
  from `core.metrics`; one that is 0, or repeats the one before it, is left out.
- **A drawing of an age:** its file in `pictures/`, drawn on the same sheet as the others, and its line in `drawing.ts`. It has to
  fit the pattern of the part "hedgehog" in `app/build/feature-parts.ts`; the young one comes with the shelf.
- **Where the hedgehog sits:** `ui/hedgehog-scene.css`. The wave covers only the hull; words stand above the box or below the wave.
- **The day, its goal and the mood:** `today.ts`; the rule itself is `moodOf` of `core.companion`. The goal is chosen in Settings
  (`ui/goal-section.tsx`). **A mood:** its three drawings in `pictures/` (rolled up two are enough), their lines in `drawing.ts`, its words in `ui/day-bar.tsx`.
- **A thing in the room:** its place and its light in `room/places.ts`, its drawing in `room/pictures/`, its words in `room/ui/describe.tsx`, its
  button in `room/ui/spots.tsx`. **A gift:** its row in `core.companion`, its symbol in `room/pictures/room-gifts.svg`, its name in `room-words/` and
  `gift-names.ts`; a garland also in `room/pictures.ts`. **What can stand there:** `thing-codes.ts`, a gift or an earned reward. **A place for both:** `room/gift-places.ts`, `room/ui/place-names.ts` and the list of its wall or floor. **What a tap on it says:** `room/ui/spot-panel.tsx`; the way back from there: `room/near-place.ts`. **A book there leads somewhere else:** `room/ui/use-ways.ts`; a way without its screen shows no button.
- **The ship:** `ship/`. `ui/ship-screen.tsx` is the page, `ui/layers.tsx` draws the ship and the cabin, `play-travel.ts` flies between them. `ship-map.ts`: where each cabin lies; `cabin-looks.ts`: what the later cabins look like; `ui/describe-fixture.ts`: what the large thing of a cabin tells. **A cabin:** its row in `core.companion`, a line in those three, its drawing in `ship/pictures/`, its words in `ship-words/`. **Furniture and paints:** the row in the core, the drawing in `ship-furn-*.svg`, the name in `ship/thing-from-sea.ts`. `voyage.ts` keeps the highest level.
- **Finds:** `finds/collection.ts` says what is in the jar and what waits; the drawings are in `finds/finds.svg`, the names and books in `finds/words/`. **Clothes:** the row in `core.companion`, the drawing in `wardrobe/clothes.svg`, made for the head that `headOf` in `drawing.ts` moves, and the name in `wardrobe/words/` and `clothes-names.ts`. Whoever shows the hedgehog draws it with `ui/hedgehog.tsx`. **Guests:** `guests/`, the texts in `room-words/`; what is collected is shown with `ui/tile-grid.tsx`.
- **How it brings a book:** `bringing/`. `rope-run.ts` and `fishing-run.ts` say how it goes on and draw nothing, `play-*.ts` move what `*-scene.tsx` has drawn, `choose-scene.ts` chooses. **A third scene:** those three files, its places in `stage.ts`, its words. **Other words:** `bringing/words/`, short ones. `bringing-at-work.tsx` plays the same scenes in the sheet of another module (slot `app.work`), quicker. Its parts are cut out of the drawings of the ages; a test compares them. **How it opens one:** `opening/`, fetched after the shelf (`ui/later-opener.tsx`): the times in `play-opening.ts`, the places in `set-table.ts`, the leap in `swing.ts`, the poses in `poses.ts`. **How it puts one back:** the times in `play-closing.ts`; the ball in `ball.ts` (its way) and `roll.ts`. **How it carries one off the shelf and back:** `play-carrying.ts`, the places in `carrier-place.ts`. **How it listens:** `listening/`, fetched with the first recording: the times in `play-putting-on.ts` and `play-taking-off.ts`; it never touches the sound, what both move in `listening-pieces.ts`, the headphones in `headphones.svg`, drawn like clothes; in the boat `boat-listener.tsx` puts them on. **How it goes into its room:** `entering/`: `room-door.tsx` is the screen and loads the room behind it, the times are in `play-entering.ts`, the deck in `deck.svg` with a hole for `hatch.svg`; `leap-home.ts` is the way out. **How it hangs something up there:** `hanging/`: `when-in-place.ts` waits until the thing is there, `stand-beside.ts` says where it stands with its ladder, `play-hanging.ts` has the times; a place that takes only what hangs gets the hammer. **How it looks for something:** `seeking/`: `seeker.tsx` draws it for the slot `app.seeker` with a glass that really makes larger, `use-doing.ts` gives it a moment for every word. **What a scene is drawn with** waits in the `wings/`: `wings.tsx` fetches it ahead, and `when-drawn.ts` tells when all of it is there. No scene may begin before that. **How it greets whoever opens the app:** `greeting/`: `when-opened.ts` says when, `play-greeting.ts` has the times; at the start it comes out of the ball with which the app begins (`start-scene.ts` of `shell.motion`). **What it celebrates:** `feasts/`: `due-feasts.ts` says what there is, `use-feast.ts` when it is shown, `play-goal.ts` and `play-level.ts` have the times, `trophy.ts` holds up a finished book for the two ways back. **Another feast:** its name in `due-feasts.ts`, its `play-*.ts`, its line in `feast-scene.tsx`, its words. The sparks are for all.
- **The growth trail:** `trail/trail-steps.ts` says what there is about each level, `trail-line.ts` how it winds. What the next level needs, in words: `next-step.ts`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`; the stored name stays. What else goes: `docs/STACK.md`, "The removal test".
