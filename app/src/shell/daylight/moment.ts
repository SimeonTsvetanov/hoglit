// The one place of this module that asks the device what time it is.
import type { Moment } from "@app/core/sessions";

/** Reads the clock and the time zone, which can both change while the app is open. The device is never asked where it is. */
export function readMoment(): Moment {
  const now = new Date();
  return {
    at: now.getTime(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    utcOffsetMinutes: -now.getTimezoneOffset(), // the browser counts the other way: from the reader's clock to UTC
  };
}
