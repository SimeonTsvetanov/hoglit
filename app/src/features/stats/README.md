# feature.stats

## What it is for
The numbers over time, on one screen with three parts: the month as a calendar with a dot for each day with a book, the year with
its twelve months, and the total. Everything is worked out from what was recorded. How far the hedgehog has grown shows
`feature.companion`. The month that opens by itself once a day and folds into the shelf (S-062) is not here yet.

## Its door
`app/src/features/stats/index.ts`: `featureStats`, the manifest. The shell finds the screen there, under the slot `main.stats`,
with its row in the menu.

## Hears and sends
Hears `session.ended`, `session.removed` and `book.finished`: whatever is drawn reads anew (`read-anew.ts`, all that is loaded for it). Sends nothing.

## Data it owns
None. It reads all sessions, facts, books, editions and places, and the `earlierGrowth`.

## Switches
Free. Switch: release. When it is off, the reader notices: no such row in the menu, no button beside the hedgehog; everything is
still recorded. The numbers that `docs/ARCHITECTURE.md` §5 gives to Pro are not shown, so a day names its books without their time.

## How to extend it
- **A number of a month or a year:** `summarise` in `periods.ts`, drawn in `ui/summary-line.tsx`. **A line of the total:** a
  `lineFrom` in `total.ts`, its label in both files of `words/`. The number itself comes from `core.metrics`; 0 is left out.
- **Gentle rules (S-065):** the days are counted from the first day of use to today; an empty day is never red and never crossed;
  the row of days stands under Total alone.
- **How large a dot is:** `periods.ts` gives 0 to 1, two hours are the largest day; `ui/dot-size.css` has the steps.
- **What stands above the water:** the slot `stats.companion`, which another module fills.
- **Where one can go:** `neighboursOfMonth`, `neighboursOfYear`; the buttons and a swipe (`ui/use-swipe.ts`) both ask them.
- The screen is loaded when it is first opened: the part "hedgehog" in `app/build/feature-parts.ts`.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
