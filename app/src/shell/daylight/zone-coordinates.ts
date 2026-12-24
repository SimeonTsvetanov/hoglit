// Where on Earth a time zone is, roughly. Nobody asks for the reader's location: the name of the zone is enough to know
// when it gets dark there.
//
// zone-coordinates.json holds the latitude and longitude of the city that names each zone, in whole degrees, as zone.tab
// of the tz database 2026e gives them (public domain, https://www.iana.org/time-zones). Browsers write some names in an
// older way, so "Asia/Calcutta" stands there beside "Asia/Kolkata".
import type { Moment } from "@app/core/sessions";
import cities from "./zone-coordinates.json" with { type: "json" };

/** A point on the globe, in degrees. South and west are negative. */
export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Asked through `Object.hasOwn`. A `Map` made of it would be a call while the file loads, and because of it a build would keep
 * the whole table also where nobody asks for the daylight.
 */
const CITIES: Readonly<Record<string, readonly number[]>> = cities;

/** The Earth turns by one degree in this many minutes. */
const MINUTES_PER_DEGREE = 4;

/**
 * Returns where the time zone of a moment is.
 *
 * A zone without a city, such as "UTC", is put on the equator, below the sun at noon on the reader's clock: there the day
 * lasts from about 6 to 18 all year, which is wrong by the least for somebody who may be anywhere.
 */
export function coordinatesOf({ timeZone, utcOffsetMinutes }: Moment): Coordinates {
  const [latitude = 0, longitude = utcOffsetMinutes / MINUTES_PER_DEGREE] = Object.hasOwn(
    CITIES,
    timeZone,
  )
    ? (CITIES[timeZone] ?? [])
    : [];
  return { latitude, longitude };
}
