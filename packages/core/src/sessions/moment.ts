// The reader's own calendar, without a clock: which day a moment falls on, and when a day begins. The device says what time
// it is and how far it is from UTC; the rest is arithmetic, so the same moment gives the same day on every device. `Date` is
// refused in the core (eslint.config.js), because most of it answers by the time zone of the device.

/** One look at the clock and the time zone of the device. */
export interface Moment {
  /** Milliseconds since 1970-01-01 UTC. */
  readonly at: number;
  /** The time zone by its usual name, such as "Europe/Sofia". */
  readonly timeZone: string;
  /** Minutes to add to UTC for the reader's clock: 120 in Sofia in winter, 180 in summer. */
  readonly utcOffsetMinutes: number;
}

/** When something was for the reader. Stored as it was, so that a later journey moves nothing to another day. */
export interface LocalTime {
  /** The day on the reader's calendar, `YYYY-MM-DD`. */
  readonly day: string;
  readonly timeZone: string;
  readonly utcOffsetMinutes: number;
}

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;

const DAYS_IN_MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

function daysInMonths(year: number): readonly number[] {
  return isLeapYear(year) ? DAYS_IN_MONTHS.with(1, 29) : DAYS_IN_MONTHS;
}

/** Writes the number of a day as `YYYY-MM-DD`. */
function writeDay(dayNumber: number): string {
  // From 1969, because a clock that was never set stands at the beginning of 1970, and west of Greenwich that is still
  // the last day of the year before.
  let year = 1969;
  let daysLeft = dayNumber + daysInYear(year);
  while (daysLeft >= daysInYear(year)) {
    daysLeft -= daysInYear(year);
    year += 1;
  }
  let month = 1;
  for (const length of daysInMonths(year)) {
    if (daysLeft < length) break;
    daysLeft -= length;
    month += 1;
  }
  const twoDigits = (part: number): string => String(part).padStart(2, "0");
  return `${String(year)}-${twoDigits(month)}-${twoDigits(daysLeft + 1)}`;
}

/** Returns the number of the reader's day: 0 for 1970-01-01, one more for each day after it. */
export function dayNumberOf({ at, utcOffsetMinutes }: Moment): number {
  return Math.floor((at + utcOffsetMinutes * MS_PER_MINUTE) / MS_PER_DAY);
}

/** Returns when a day begins on the clock of `moment`: its midnight, in milliseconds since 1970-01-01 UTC. */
export function startOfDay(dayNumber: number, { utcOffsetMinutes }: Moment): number {
  return dayNumber * MS_PER_DAY - utcOffsetMinutes * MS_PER_MINUTE;
}

/** Returns what a record keeps of a moment, beside the moment itself. */
export function localTimeOf(moment: Moment): LocalTime {
  const { timeZone, utcOffsetMinutes } = moment;
  return { day: writeDay(dayNumberOf(moment)), timeZone, utcOffsetMinutes };
}
