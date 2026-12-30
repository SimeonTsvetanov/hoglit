// When this reader reads most.
import type { Session } from "../../contracts/index.ts";
import { isByHand } from "../../sessions/index.ts";
import { weekdayOf } from "../calendar.ts";
import { defineMetric, largestOf } from "../metric.ts";

const SECONDS_PER_HOUR = 3_600;
const HOURS_PER_DAY = 24;

/** Adds the time of one session to the hours it went through. The breaks in it are not known, so it counts as one piece. */
function addToHours(
  hours: Map<number, number>,
  { startedAt, utcOffsetMinutes, activeSeconds }: Session,
): void {
  const start = Math.floor(startedAt / 1_000) + utcOffsetMinutes * 60;
  // Midnight cuts a session, so none has more than a day; a damaged one must not keep this busy.
  let left = Math.min(activeSeconds, HOURS_PER_DAY * SECONDS_PER_HOUR);
  let at = start;
  while (left > 0) {
    const inHour = Math.min(left, SECONDS_PER_HOUR - (at % SECONDS_PER_HOUR));
    const hour = Math.floor(at / SECONDS_PER_HOUR) % HOURS_PER_DAY;
    hours.set(hour, (hours.get(hour) ?? 0) + inHour);
    left -= inHour;
    at += inHour;
  }
}

/** The hour of the day with the most reading, 0 to 23 by the clock of the reader at that time. */
export const hourFavourite = defineMetric({
  id: "hour.favourite",
  unit: "hour",
  calculate: ({ sessions }) => {
    const hours = new Map<number, number>();
    // Of what was written down by hand nobody knows the hour.
    for (const session of sessions) if (!isByHand(session)) addToHours(hours, session);
    return largestOf(hours);
  },
});

/** The day of the week with the most reading, 0 for Monday. */
export const weekdayFavourite = defineMetric({
  id: "weekday.favourite",
  unit: "weekday",
  calculate: ({ sessions }) => {
    const weekdays = new Map<number, number>();
    for (const { day, activeSeconds } of sessions) {
      const weekday = weekdayOf(day);
      weekdays.set(weekday, (weekdays.get(weekday) ?? 0) + activeSeconds);
    }
    return largestOf(weekdays);
  },
});
