// The one look at the clock of the device. Core counts, and gets the moment from here.
import type { Moment } from "@app/core/sessions";

/** Returns the time now, with the time zone of the device. */
export function readClock(): Moment {
  const now = new Date();
  return {
    at: now.getTime(),
    timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
    // The browser counts the other way round: from the reader's clock to UTC. Not `-now…`, which would make a -0 of 0.
    utcOffsetMinutes: 0 - now.getTimezoneOffset(),
  };
}
