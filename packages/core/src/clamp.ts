// Keeps numbers inside their limits.

/** The smallest and the largest value a number may have, both included. */
export interface Limits {
  readonly min: number;
  readonly max: number;
}

/**
 * Returns the value, or the nearest limit when the value lies outside the limits.
 *
 * @param value - The number to check; `NaN` stays `NaN`.
 * @param limits - The allowed range.
 * @returns A number from `min` to `max`, or `NaN` when the value is `NaN`.
 * @throws {@link RangeError} when a limit is `NaN` or `min` is greater than `max`. Equal limits are allowed.
 *
 * @example
 * clamp(140, { min: 0, max: 100 }); // 100
 */
export function clamp(value: number, { min, max }: Limits): number {
  // Written as a negation on purpose: a comparison with NaN is always false, so this also refuses NaN limits.
  if (!(min <= max)) {
    throw new RangeError(
      `limits must be numbers with min ≤ max, got min ${String(min)} and max ${String(max)}`,
    );
  }
  return Math.min(Math.max(value, min), max);
}
