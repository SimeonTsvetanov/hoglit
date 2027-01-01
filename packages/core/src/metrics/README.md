# core.metrics

## What it is for
Every number about reading, each a small query with a name: 24 of them, over everything, some days or one book. It
calculates and nothing else: it does not read the storage, record, choose what a screen shows, or write a number in words.

## Its door
`@app/core/metrics`, which is `index.ts`. `coreMetrics`: the manifest.
- `measure(id, records, { days, bookId })`: one number. 0 when there is nothing yet; `undefined` when there is no answer, such
  as a favourite hour before the first session. `measureByDay`, `secondsByDay` (the time alone, light enough for the shelf), `measureByMonth`: the same for each day or month with reading.
- `firstDayOf`, `daysThatCount`: the first day of use, and how many days have passed since. `booksOn`: the books of some days.
- `ReadingRecords`: what a caller hands over, all stored records at once, with the growth of a deleted history and today.
- `weekOf`, `weekdayOf`, `weeksOfMonth`, `daysOfMonth`, `moveMonth`, `countDays`, `writeDay`, `numberOfDay` (a day as a number): the calendar, without a clock. `Days`, `Selection`: how a part is chosen.
- `@app/core/metrics/kit`, for tests alone: made-up reading, `readFor`, `finished`, `recordsWith`, `anyRecords`, on the day `TODAY`, which begins at `MIDNIGHT`.
- `METRICS`: the list, with the unit of each. `MetricId`, `Metric`, `Unit`: their types.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
None. Nothing here is stored, not even a sum for each day: asked anew, a number is always true. Whoever measures that this is
too slow with years of sessions adds the sums as a cache, never as the only copy.

## Switches
None: a rule of the core is always there. Which numbers belong to Pro is decided where they are shown.

## How to extend it
- **A number:** its `defineMetric` in a file under `numbers/`, and its line in `METRICS`
  ([recipe](../../../../docs/EXTENDING.md)). The kit then asks it by itself: the same in any order, never endless, 0 at first.
- **A record that no number has used so far:** a list in `ReadingRecords`, and in `selectRecords` what a day and a book choose.
- **The rules that are ours** stand beside the numbers: 250 words are a page, a book is abandoned after 90 days, a session counts
  from a minute, a row of days still stands when yesterday was its last.

## How to remove it
With `feature.companion` and `feature.stats`, which show the numbers. Nothing stored would be lost.
