// A way that is listed in steps, evenly over its time, read at a moment between two of them. Only numbers.

/**
 * Returns one measure of a way after a part of its time, from 0 to 1: straight between the two steps around that moment, which is how
 * the browser moves from one step to the next.
 */
export function readAt<Step>(
  steps: readonly Step[],
  part: number,
  read: (step: Step) => number,
): number {
  const at = Math.min(Math.max(part, 0), 1) * (steps.length - 1);
  const [before, after] = [steps[Math.floor(at)], steps[Math.ceil(at)]];
  if (before === undefined || after === undefined) return 0; // a way without a step leads nowhere
  return read(before) + (read(after) - read(before)) * (at - Math.floor(at));
}
