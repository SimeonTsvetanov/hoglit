// Where the sun stands, by the simplest formulas that are right to about half an hour, up to about 60 degrees of
// latitude; nearer to the poles, where the sun rises and sets at a flat angle, it can be two hours. They leave out that
// the Earth moves faster around the sun in January than in July, and that the air bends the light at the horizon.
import type { Coordinates } from "./zone-coordinates.ts";

/** Where the sun stands for somebody on the ground. */
export interface Sun {
  /** Degrees above the horizon: 90 is overhead, 0 is rising or setting, negative is below. */
  readonly height: number;
  /**
   * Degrees that the Earth has turned since the sun stood highest: -180 to 180, 15 for each hour, negative before noon.
   * Astronomers call it the hour angle. It is not the direction in which the sun is seen.
   */
  readonly sinceNoon: number;
}

const MS_PER_DAY = 86_400_000;
const DAYS_PER_YEAR = 365.2422;
/** How far the axis of the Earth leans, in degrees: the reason why days are long in summer and short in winter. */
const AXIAL_TILT = 23.44;
/** A shortest day of the north: from here on the sun moves north for half a year. */
const WINTER_SOLSTICE = Date.UTC(2026, 11, 21, 20, 50);

const FULL_TURN = 360;
const inRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const inDegrees = (radians: number): number => (radians * 180) / Math.PI;

/** Returns the latitude at which the sun is overhead at noon. */
function latitudeOfSun(at: number): number {
  const years = (at - WINTER_SOLSTICE) / (DAYS_PER_YEAR * MS_PER_DAY);
  return -AXIAL_TILT * Math.cos(inRadians(years * FULL_TURN));
}

/** Returns how far the Earth has turned at a longitude since noon there. */
function turnSinceNoon(at: number, longitude: number): number {
  const sinceNoonInGreenwich = (at / MS_PER_DAY - 0.5) * FULL_TURN;
  const turned = (sinceNoonInGreenwich + longitude) % FULL_TURN;
  // `%` keeps the sign and goes up to a full turn. Beyond half a turn the next noon is nearer than the last one.
  if (turned > FULL_TURN / 2) return turned - FULL_TURN;
  return turned < -FULL_TURN / 2 ? turned + FULL_TURN : turned;
}

/**
 * Returns where the sun stands at a moment, in milliseconds since 1970-01-01 UTC.
 *
 * No clock on a wall takes part in it, so summer time cannot make it wrong.
 */
export function sunAt(at: number, { latitude, longitude }: Coordinates): Sun {
  const sinceNoon = turnSinceNoon(at, longitude);
  const north = inRadians(latitude);
  const sun = inRadians(latitudeOfSun(at));
  // The sine of the height, by the cosine rule of a triangle on a globe: the pole, the reader, and the point below the sun.
  const sine =
    Math.sin(north) * Math.sin(sun) +
    Math.cos(north) * Math.cos(sun) * Math.cos(inRadians(sinceNoon));
  return { height: inDegrees(Math.asin(sine)), sinceNoon };
}

/** Tells whether the sun stays up all day and night at a latitude: the summer near a pole. */
export function isMidnightSun(at: number, { latitude }: Coordinates): boolean {
  // At its lowest, at midnight, the sun stands this sum less 90 degrees high.
  return Math.abs(latitude + latitudeOfSun(at)) >= 90;
}
