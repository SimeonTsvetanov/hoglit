// The little arithmetic of a movement. Times are in seconds, places in the units of the scene.

/** Keeps a number between two others, 0 and 1 when nothing else is said. */
export const clamp = (value: number, least = 0, most = 1): number =>
  Math.min(most, Math.max(least, value));

/** Goes from one number to another: 0 is the first, 1 the second. */
export const mix = (from: number, to: number, part: number): number => from + (to - from) * part;

/** Begins and ends slowly. */
export function smooth(part: number): number {
  const at = clamp(part);
  return at * at * (3 - 2 * at);
}

/** Goes a little too far and comes back. */
export function overshoot(part: number): number {
  const at = clamp(part) - 1;
  return 1 + 2.4 * at ** 3 + 1.4 * at ** 2;
}

/** Up and down again once. Nothing before the beginning and after the end. */
export const arc = (part: number): number => Math.sin(Math.PI * clamp(part));

/** Writes a number for a drawing. One digit is finer than a point of any screen. */
export const write = (value: number): string => value.toFixed(1);

/** A place in the scene. */
export type Point = readonly [x: number, y: number];

/** Writes a place into a transform. */
export const moveTo = (x: number, y: number): string => `translate(${write(x)} ${write(y)})`;
