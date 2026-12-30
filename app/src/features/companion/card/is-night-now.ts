// Whether a picture for sharing is one of the night: as it is outside now.
import { daylightAt, readMoment } from "../../../shell/daylight/index.ts";

/** From here on it is dark. */
const DARK = 0.5;

/** Looks at the clock. */
export const isNightNow = (): boolean => daylightAt(readMoment()).darkness > DARK;
