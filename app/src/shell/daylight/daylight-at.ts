// Which part of the day it really is, from the clock, the date and the time zone alone.
import type { Moment } from "@app/core/sessions";
import { isMidnightSun, type Sun, sunAt } from "./sun.ts";
import { coordinatesOf } from "./zone-coordinates.ts";

/** `sunset` is the evening from the first orange light until it is dark. The morning goes from `night` to `day` at once. */
export type PartOfDay = "day" | "sunset" | "night";

/** What the light outside is like. */
export interface Daylight {
  readonly part: PartOfDay;
  /** From 0, while the sun is up, to 1, when it is so dark that one needs a lamp to read. */
  readonly darkness: number;
  readonly sun: Sun;
}

/** Below this height, in degrees, the evening sun colours the sky. It sets about 20 minutes later in Sofia. */
const LOW_SUN = 3;
/** The end of civil twilight: from here on one needs a lamp to read. */
const LAMPS_ON = -6;

function partOf({ height, sinceNoon }: Sun): PartOfDay {
  const isMorning = sinceNoon < 0;
  if (height >= (isMorning ? 0 : LOW_SUN)) return "day";
  return isMorning || height < LAMPS_ON ? "night" : "sunset";
}

/**
 * Returns the light at a moment in its time zone: approximate, because a zone is large and nobody asks where the reader is.
 *
 * Where the sun does not set in June it is always `day` then, however low it stands. Where it does not rise in December,
 * the twilight after noon is `sunset`, and all the rest is `night`.
 *
 * @example
 * const { part } = daylightAt(readMoment());
 */
export function daylightAt(moment: Moment): Daylight {
  const coordinates = coordinatesOf(moment);
  const sun = sunAt(moment.at, coordinates);
  const darkness = Math.min(Math.max(sun.height / LAMPS_ON, 0), 1);
  const part = isMidnightSun(moment.at, coordinates) ? "day" : partOf(sun);
  return { part, darkness, sun };
}
