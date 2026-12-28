// The leap of the hedgehog with the cover, written out moment by moment. It dives off the page before the cover lies, and both have to be
// one movement (pieces.ts, `takingTurns`): an easing over the whole leap cannot be cut off, so the leap is listed as it looks with it.
// Only numbers.
import { type Curve, easedBy, timeOf } from "./eased.ts";
import { readAt } from "./between.ts";
import type { Step } from "./swing.ts";

/** So far apart the moments are, in milliseconds: nearer than a screen draws, so the straight pieces between them are not seen. */
const APART_MS = 10;

/** How the hedgehog stands at one moment. */
export interface Moment extends Step {
  /** How much of the time until the leap is broken off has passed, from 0 to 1. */
  readonly part: number;
}

/** The time of a leap. */
interface LeapTime {
  /** How long the whole leap takes, in milliseconds. */
  readonly duration: number;
  /** Its easing over that time. */
  readonly curve: Curve;
  /** After so many milliseconds it is broken off. */
  readonly until: number;
}

/**
 * Lists where the hedgehog is, from the beginning of its leap until that is broken off: every few milliseconds, and at each moment at
 * which it reaches a step of its way, where it turns.
 */
export function leapUntil(
  steps: readonly Step[],
  { duration, curve, until }: LeapTime,
): readonly Moment[] {
  const eased = easedBy(curve);
  const pieces = Math.max(1, Math.ceil(until / APART_MS));
  const even = Array.from({ length: pieces + 1 }, (_, at) => at / pieces);
  const turns = steps
    .map((_, at) => (timeOf(eased, at / (steps.length - 1)) * duration) / until)
    .filter((part) => part > 0 && part < 1);
  return [...even, ...turns]
    .toSorted((one, other) => one - other)
    .map((part) => {
      const done = eased((part * until) / duration);
      return {
        part,
        x: readAt(steps, done, (step) => step.x),
        y: readAt(steps, done, (step) => step.y),
        lean: readAt(steps, done, (step) => step.lean),
      };
    });
}
