// How many books were begun, finished and left.
import { numberOfDay } from "../calendar.ts";
import { defineMetric } from "../metric.ts";
import { booksFinishedIn, booksReadIn } from "../records.ts";

/** A book that nobody opened for so many days counts as left. Three months, because a holiday is no farewell. Ours. */
const LEFT_AFTER_DAYS = 90;

/** Books that were opened to be read at least once. */
export const booksStarted = defineMetric({
  id: "books.started",
  unit: "books",
  calculate: (records) => booksReadIn(records).size,
});

/** Different books that were read to their end. */
export const booksFinished = defineMetric({
  id: "books.finished",
  unit: "books",
  calculate: (records) => booksFinishedIn(records).size,
});

/** Books that were begun, never finished, and not opened for {@link LEFT_AFTER_DAYS} days. */
export const booksAbandoned = defineMetric({
  id: "books.abandoned",
  unit: "books",
  calculate: (records) => {
    const lastDay = numberOfDay(records.today) - LEFT_AFTER_DAYS;
    const recent = records.sessions.filter(({ day }) => numberOfDay(day) > lastDay);
    const done = new Set([
      ...booksFinishedIn(records),
      // The fact goes with a deleted reading history, and the book still knows it.
      ...records.books.filter(({ isFinished }) => isFinished).map(({ id }) => id),
      ...booksReadIn({ ...records, sessions: recent }),
    ]);
    return [...booksReadIn(records)].filter((bookId) => !done.has(bookId)).length;
  },
});
