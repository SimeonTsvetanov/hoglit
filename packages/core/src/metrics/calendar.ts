// Counting with days as the records write them, YYYY-MM-DD. `Date` is refused in the core, and arithmetic is enough: a day has
// no time zone. Two days in this form compare as texts, so "before" and "after" need nothing from here.
import { localTimeOf } from "../sessions/index.ts";

const MS_PER_DAY = 24 * 60 * 60 * 1_000;
const DAYS_PER_WEEK = 7;
/** 1970-01-01, the day with the number 0, was a Thursday: three days after a Monday. */
const FIRST_WEEKDAY = 3;
const DAYS_PER_400_YEARS = 146_097;
/** The number of 1970-01-01 when the days are counted from 0000-03-01. */
const DAYS_BEFORE_1970 = 719_468;

/** Some days in a row, the first and the last one included. */
export interface Days {
  readonly from: string;
  readonly to: string;
}

/**
 * Returns the number of a day: 0 for 1970-01-01, one more for each day after it.
 *
 * The year is taken to begin in March: then the leap day is its last day, and no month before it has to know of it.
 */
export function numberOfDay(day: string): number {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear = Math.floor((153 * ((month + 9) % 12) + 2) / 5) + date - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * DAYS_PER_400_YEARS + dayOfEra - DAYS_BEFORE_1970;
}

/** Writes the number of a day as YYYY-MM-DD, as `core.sessions` writes the day of a session. */
export function writeDay(dayNumber: number): string {
  return localTimeOf({ at: dayNumber * MS_PER_DAY, timeZone: "UTC", utcOffsetMinutes: 0 }).day;
}

/** Returns which day of the week it is: 0 for Monday, 6 for Sunday. */
export function weekdayOf(day: string): number {
  return (((numberOfDay(day) + FIRST_WEEKDAY) % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK;
}

/** Returns the week of a day, from Monday to Sunday. */
export function weekOf(day: string): Days {
  const monday = numberOfDay(day) - weekdayOf(day);
  return { from: writeDay(monday), to: writeDay(monday + DAYS_PER_WEEK - 1) };
}
