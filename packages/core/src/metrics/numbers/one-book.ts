// Numbers about one book. The records that arrive here are only those of that book.
import { learnSpeed, measureLeft, secondsToRead } from "../../sessions/index.ts";
import { numberOfDay } from "../calendar.ts";
import { defineMetric, sumOf } from "../metric.ts";

/** Returns the earliest of some days. As texts they are in the order of the calendar. */
const firstOf = (days: readonly string[]): string | undefined => days.toSorted()[0];

/** Days from the first session to the end of the book, both included. No answer before the book is finished. */
export const bookDaysToFinish = defineMetric({
  id: "book.daysToFinish",
  unit: "days",
  isAboutOneBook: true,
  calculate: ({ sessions, facts }) => {
    const begun = firstOf(sessions.map(({ day }) => day));
    const finished = firstOf(
      facts.filter(({ what }) => what === "book.finished").map(({ day }) => day),
    );
    if (begun === undefined || finished === undefined) return undefined;
    return Math.max(1, numberOfDay(finished) - numberOfDay(begun) + 1);
  },
});

/** All time with the book. */
export const bookTimeSpent = defineMetric({
  id: "book.timeSpent",
  unit: "seconds",
  isAboutOneBook: true,
  calculate: ({ sessions }) => sumOf(sessions, ({ activeSeconds }) => activeSeconds),
});

/** How long the rest of the book takes this reader, at the speed of this book. No answer until its text is counted. */
export const bookTimeLeft = defineMetric({
  id: "book.timeLeft",
  unit: "seconds",
  isAboutOneBook: true,
  calculate: ({ sessions, editions, places }) => {
    // Of several editions, the one read last. Of two at one moment the smaller id, so that no order decides.
    const place = places.toSorted((a, b) => b.movedAt - a.movedAt || (a.id < b.id ? -1 : 1))[0];
    const outline = editions.find(({ id }) => id === place?.id)?.outline;
    const left = place && measureLeft(outline, place.locator);
    return left && secondsToRead(left.book.words, learnSpeed(sessions));
  },
});
