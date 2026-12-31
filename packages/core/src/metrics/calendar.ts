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

const MONTHS_PER_YEAR = 12;

/**
 * Moves a month, YYYY-MM, by so many months.
 *
 * @example
 * moveMonth("2026-12", 1); // "2027-01"
 */
export function moveMonth(month: string, by: number): string {
  const [year = 0, number = 1] = month.split("-").map(Number);
  const months = year * MONTHS_PER_YEAR + number - 1 + by;
  const moved = String((months % MONTHS_PER_YEAR) + 1).padStart(2, "0");
  return `${String(Math.floor(months / MONTHS_PER_YEAR)).padStart(4, "0")}-${moved}`;
}

/** Returns the days of a month, YYYY-MM, from the first to the last. */
export function daysOfMonth(month: string): Days {
  const next = numberOfDay(`${moveMonth(month, 1)}-01`);
  return { from: `${month}-01`, to: writeDay(next - 1) };
}

/**
 * Divides a month, YYYY-MM, into weeks from Monday to Sunday. Where another month has its days, there is `undefined`.
 *
 * @example
 * weeksOfMonth("2026-12")[0]; // [undefined, "2026-12-01", "2026-12-02", …]
 */
export function weeksOfMonth(month: string): readonly (readonly (string | undefined)[])[] {
  const { from, to } = daysOfMonth(month);
  const first = numberOfDay(from) - weekdayOf(from);
  const weeks = Math.ceil((numberOfDay(to) - first + 1) / DAYS_PER_WEEK);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, weekday) => {
      const day = writeDay(first + week * DAYS_PER_WEEK + weekday);
      return day >= from && day <= to ? day : undefined;
    }),
  );
}

/** Returns how many days there are, the first and the last included. 0 when the last comes before the first. */
export function countDays({ from, to }: Days): number {
  return Math.max(0, numberOfDay(to) - numberOfDay(from) + 1);
}
