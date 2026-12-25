// Which season it is outside, from the date and the time zone alone.
import type { Moment } from "@app/core/sessions";
import { coordinatesOf } from "./zone-coordinates.ts";

/** A season as people count it, in whole months: winter is December, January and February north of the equator. */
export type Season = "winter" | "spring" | "summer" | "autumn";

const SEASONS = ["winter", "spring", "summer", "autumn"] as const satisfies readonly Season[];
/** Nearer to the equator than this, in degrees, there is no winter. */
const TROPICS = 23.5;

/**
 * Returns the season at a moment in its time zone. South of the equator it is half a year ahead, and in the tropics it is always
 * summer.
 *
 * @example
 * seasonAt(readMoment());
 */
export function seasonAt(moment: Moment): Season {
  const { latitude } = coordinatesOf(moment);
  if (Math.abs(latitude) < TROPICS) return "summer";
  const local = new Date(moment.at + moment.utcOffsetMinutes * 60_000);
  const month = local.getUTCMonth() + (latitude < 0 ? 6 : 0);
  // December is the first month of the winter.
  return SEASONS[Math.floor(((month + 1) % 12) / 3)] ?? "summer";
}
