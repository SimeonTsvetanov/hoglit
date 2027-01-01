// Where the home page comes to rest: the top of every place that the styles mark (`.stop`), from the first picture to the part that
// scrolls freely.

/** How far beside a stop, in pixels, still counts as standing on it: browsers round a position in their own ways. */
const BESIDE = 2;

/** Which way the visitor pushes: 1 is down the page, -1 is up. */
export type Way = 1 | -1;

/**
 * Returns the stop that a push leads to, or `undefined` where there is none that way.
 *
 * @param stops - The stops from the top of the page down.
 * @param from - How far the page is scrolled now.
 */
export function findNextStop(stops: readonly number[], from: number, way: Way): number | undefined {
  return way === 1
    ? stops.find((stop) => stop > from + BESIDE)
    : stops.findLast((stop) => stop < from - BESIDE);
}

/** Returns the stop that is nearest, or `undefined` where there are none. */
export function findNearestStop(stops: readonly number[], from: number): number | undefined {
  return stops.toSorted((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
}

/**
 * Says whether the page scrolls by itself here: below the last stop it is a page like any other, until a push would lead back
 * over that stop.
 *
 * @param push - How far the browser would scroll by itself, in pixels; less than 0 is up.
 */
export function scrollsFreely(stops: readonly number[], from: number, push: number): boolean {
  const last = stops.at(-1);
  if (last === undefined) return true;
  return from >= last - BESIDE && (push > 0 || from + push >= last);
}
