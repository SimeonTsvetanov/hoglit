// How a scene keeps up with the clock when frames come late.

/** The springs of a scene fly apart when they are moved further than this at once. */
export const LONGEST_STEP = 0.05;

/** After a while in the background a scene goes on nearly from where it was, and does not run through all that it missed. */
export const MOST_AT_ONCE = 0.5;

/**
 * Divides the seconds since the last frame into steps that a scene can make one after the other.
 *
 * On a busy phone a frame can take a fifth of a second. Moved by one short step for each, the scene would last many times as
 * long, and its window with it.
 */
export function stepsFor(seconds: number): readonly number[] {
  const wanted = Math.min(MOST_AT_ONCE, Math.max(0, seconds));
  const count = Math.max(1, Math.ceil(wanted / LONGEST_STEP - 1e-6));
  return Array.from({ length: count }, () => wanted / count);
}
