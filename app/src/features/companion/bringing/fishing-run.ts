// How the fishing goes: the hedgehog casts, waits as long as the file takes, and then the book bites. Nothing is drawn here.
import { mix, overshoot, smooth } from "./measures.ts";
import { type Arrival, percentOf } from "./rope-run.ts";

/** Where the fishing stands. Times are in seconds since the scene has begun. */
export interface FishingRun {
  readonly time: number;
  /** When the book has come to the hook. */
  readonly bitAt: number | undefined;
  /** When it has left the water. */
  readonly liftedAt: number | undefined;
  /** How much of the file the number below the scene has counted, from 0 to 1. */
  readonly counted: number;
  /** That number. It is 100 when the book is out of the water, and not before. */
  readonly percent: number;
}

/** The beginning: the rod is still up. */
export const FISHING_START: FishingRun = {
  time: 0,
  bitAt: undefined,
  liftedAt: undefined,
  counted: 0,
  percent: 0,
};

/** The rod swings back, then forward; the float flies and lies on the water. */
export const CAST = { back: 0.7, forward: 0.95, flies: 0.92, lands: 1.52 } as const;

/** After the bite: the book swims to the hook, the hedgehog sees it, both pull, and out it comes. */
export const BITE = { comes: 0.75, seen: 0.6, fights: 0.9, lifted: 1.7 } as const;

/** How much of the file is counted in a second at most: a small one is there at once, and the number still runs up to it. */
const COUNTED_IN_A_SECOND = 0.6;

/** Returns how it stands so many seconds later. */
export function fishOn(run: FishingRun, seconds: number, { isThere, part }: Arrival): FishingRun {
  const time = run.time + seconds;
  const bitAt = run.bitAt ?? (isThere && time > CAST.lands + 0.2 ? time : undefined);
  const isOut = bitAt !== undefined && time - bitAt > BITE.lifted;
  const liftedAt = run.liftedAt ?? (isOut ? time : undefined);
  const counted = Math.min(isThere ? 1 : part, run.counted + seconds * COUNTED_IN_A_SECOND);
  const percent = liftedAt === undefined ? percentOf(counted, run.percent) : 100;
  return { time, bitAt, liftedAt, counted, percent };
}

/** Returns how it stands for a reader who wants no motion: the float lies on the water, or the book is caught. */
export const caughtAt = ({ isThere, part }: Arrival): FishingRun =>
  isThere
    ? { time: 60, bitAt: 0, liftedAt: 0, counted: 1, percent: 100 }
    : { ...FISHING_START, time: CAST.lands + 2, counted: part, percent: percentOf(part, 0) };

/** Says how far the rod is swung, in degrees: above 0 it is over the shoulder. */
export function swingAt(time: number): number {
  if (time < CAST.back) return smooth(time / 0.6) * 34;
  if (time < CAST.forward) return mix(34, -16, smooth((time - CAST.back) / 0.22));
  return -16 * (1 - overshoot((time - CAST.forward) / 0.7));
}

/** Now and then something only nibbles, from 0 to 1. */
export function nibbleAt({ time, bitAt }: FishingRun): number {
  const isMoment = bitAt === undefined && time > 3 && time % 6.2 > 5.5;
  return isMoment ? Math.max(0, Math.sin(time * 9)) : 0;
}

/** Whether the book is on the hook and pulls. */
export const isFighting = ({ time, bitAt, liftedAt }: FishingRun): boolean =>
  bitAt !== undefined && liftedAt === undefined && time - bitAt > BITE.fights;
