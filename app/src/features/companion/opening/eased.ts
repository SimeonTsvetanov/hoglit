// The easing of a movement as numbers. The browser reckons with it by itself, but a movement that goes on in another one before it is over
// has to be written out moment by moment (leap-on.ts), and for that the same curve is reckoned here.

/** The four numbers of a `cubic-bezier()`. */
export type Curve = readonly [number, number, number, number];

/** Writes the curve as the browser reads it. */
export const written = (curve: Curve): string => `cubic-bezier(${curve.join(", ")})`;

/** One coordinate of the curve at its own parameter, between the ends 0 and 1. */
const along = (first: number, second: number, at: number): number =>
  3 * first * at * (1 - at) ** 2 + 3 * second * at ** 2 * (1 - at) + at ** 3;

/** How often the parameter is halved: far more exact than a pixel can show. */
const ROUNDS = 32;

/** Returns the function that says how much of the way is done after a part of the time, both from 0 to 1. */
export function easedBy([x1, y1, x2, y2]: Curve): (time: number) => number {
  return (time) => {
    if (time <= 0) return 0;
    if (time >= 1) return 1;
    // The time grows with the parameter, so the parameter of a time lies between two that are halved again and again.
    let [low, high] = [0, 1];
    for (let round = 0; round < ROUNDS; round += 1) {
      const middle = (low + high) / 2;
      if (along(x1, x2, middle) < time) low = middle;
      else high = middle;
    }
    return along(y1, y2, (low + high) / 2);
  };
}

/**
 * Returns after which part of the time so much of the way is done: an easing read the other way round. Only for one that never goes
 * back.
 */
export function timeOf(eased: (time: number) => number, done: number): number {
  let [early, late] = [0, 1];
  for (let round = 0; round < ROUNDS; round += 1) {
    const middle = (early + late) / 2;
    if (eased(middle) < done) early = middle;
    else late = middle;
  }
  return (early + late) / 2;
}
