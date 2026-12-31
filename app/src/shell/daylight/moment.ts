// The one place of this module that asks the device what time it is.
import type { Moment } from "@app/core/sessions";

/** Tells of a moment what a record keeps of it. */
function tell(date: Date): Moment {
  return {
    at: date.getTime(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    utcOffsetMinutes: -date.getTimezoneOffset(), // the browser counts the other way: from the reader's clock to UTC
  };
}

/** Reads the clock and the time zone, which can both change while the app is open. The device is never asked where it is. */
export function readMoment(): Moment {
  return tell(new Date());
}

/**
 * Returns the moment at which the clock of the reader shows this on a day, with the summer time of that day.
 *
 * @param day - YYYY-MM-DD.
 * @param minutes - Since midnight.
 */
export function momentOf(day: string, minutes: number): Moment {
  const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
  return tell(new Date(year, month - 1, date, 0, minutes));
}
