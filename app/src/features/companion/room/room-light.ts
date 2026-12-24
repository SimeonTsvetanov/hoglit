// The light in the room: which colours the sky, the sea and the pane of the window have now, and how strongly the lamps shine.
// It follows the sun of `shell.daylight` alone, never the look that the reader has chosen.
import type { Daylight } from "../../../shell/daylight/index.ts";

/** The light of one moment. Every colour is written as `#rrggbb`. */
export interface RoomLight {
  /** Around the room: the sky from above to below, and the sea. */
  readonly sky: readonly [upper: string, lower: string];
  readonly water: readonly [upper: string, lower: string];
  /** Behind the window. */
  readonly pane: string;
  readonly sea: string;
  /** The sun, or the moon at night, and what falls through the window onto the floor. */
  readonly inSky: string;
  readonly beam: string;
  readonly isSunUp: boolean;
  /** Where the sun or the moon stands in the window, in the units of the drawing of the wall. */
  readonly at: { readonly x: number; readonly y: number };
  /** From 0, a bright day, to 1. */
  readonly darkness: number;
  /** How strongly the lamps shine, from 0 to 1: they are on before it is quite dark. */
  readonly lamps: number;
}

/** The colours of a thing by day, at night, and when the sun is low. */
type Tone = readonly [day: string, night: string, low: string];

const TONES = {
  skyUpper: ["#BFE6F5", "#1C0B22", "#FFB38A"],
  skyLower: ["#FFF1D6", "#6B2148", "#FFD9A0"],
  waterUpper: ["#7FD0D8", "#A8325E", "#FF9C86"],
  waterLower: ["#3FA3B8", "#4A1440", "#C4557C"],
  pane: ["#8FD4F0", "#2A0F33", "#FF9E6B"],
  sea: ["#2F9BB5", "#7A2152", "#C2557A"],
} as const satisfies Readonly<Record<string, Tone>>;

/** The window: from its left edge to its right one, and from the sea up to the arch. */
const PANE = { middle: 149, halfWidth: 38, horizon: 176, height: 68 };
/** Seen through the window the sun stands as high as it gets from here on, in degrees. */
const HIGH_SUN = 45;
/** Half of the disc is below the horizon. */
const SETS_AT = -0.8;

/** Mixes two colours: 0 is all of the first, 1 all of the second. */
export function mixColours(first: string, second: string, share: number): string {
  const partAt = (at: number): string => {
    const [one, other] = [first, second].map((colour) => parseInt(colour.slice(at, at + 2), 16));
    const mixed = Math.round((one ?? 0) * (1 - share) + (other ?? 0) * share);
    return mixed.toString(16).padStart(2, "0");
  };
  return `#${partAt(1)}${partAt(3)}${partAt(5)}`;
}

/** Works out the light of the room from where the sun stands. */
export function lightOf({ darkness, sun }: Pick<Daylight, "darkness" | "sun">): RoomLight {
  // The warm light of a low sun: strongest just above the horizon, gone ten degrees higher.
  const warmth = Math.exp(-(((sun.height - 1) / 5) ** 2)) * 0.8;
  const tone = ([day, night, low]: Tone): string =>
    mixColours(mixColours(day, night, darkness), low, warmth);
  const isSunUp = sun.height > SETS_AT;
  return {
    sky: [tone(TONES.skyUpper), tone(TONES.skyLower)],
    water: [tone(TONES.waterUpper), tone(TONES.waterLower)],
    pane: tone(TONES.pane),
    sea: tone(TONES.sea),
    inSky: isSunUp ? mixColours("#FFF3B0", "#FF7A3D", warmth) : "#FFF3CF",
    beam: isSunUp ? mixColours("#FFF7C9", "#FFB074", warmth) : "#FFC9A8",
    isSunUp,
    at: isSunUp ? placeOfSun(sun) : placeOfMoon(sun.sinceNoon),
    darkness,
    lamps: Math.min(1, darkness * 1.6),
  };
}

function placeOfSun({ height, sinceNoon }: Daylight["sun"]): RoomLight["at"] {
  const aside = Math.max(-1, Math.min(1, sinceNoon / 110));
  const share = Math.max(0, Math.min(1, height / HIGH_SUN));
  return { x: PANE.middle + PANE.halfWidth * aside, y: PANE.horizon - PANE.height * share };
}

/** The moon goes the way of the sun in half a turn, and stands highest at midnight. Nobody can tell the time by it. */
function placeOfMoon(sinceNoon: number): RoomLight["at"] {
  const share = Math.max(0, Math.min(1, (((sinceNoon + 360) % 360) - 90) / 180));
  return {
    x: PANE.middle + PANE.halfWidth * (2 * share - 1),
    y: PANE.horizon - 22 - 40 * Math.sin(Math.PI * share),
  };
}

const MS_PER_DAY = 86_400_000;
/** From one new moon to the next, in days. */
const MONTH_OF_MOON = 29.530_588_853;
/** A new moon. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/** Returns the age of the moon: 0 is a new one, 0.5 a full one, almost 1 the last thin crescent. */
export function moonPhaseAt(at: number): number {
  const months = (at - NEW_MOON) / (MONTH_OF_MOON * MS_PER_DAY);
  return months - Math.floor(months);
}
