// Whether somebody may sign in: from 16, the highest limit that any country of the EU has set (docs/PROFILE.md).

/** From this age on a reader may sign in. */
export const AGE_TO_SIGN_IN = 16;

/** Nobody alive was born before it: another number is a slip of the finger. */
const EARLIEST_BIRTH = 1900;

/**
 * Judges a year of birth. The answer is not kept anywhere, and neither is the year.
 *
 * Of somebody who turns 16 this year nobody knows whether the day has come, so they wait until the next one.
 *
 * @param written - What the reader has typed.
 * @param now - The current year.
 * @returns `undefined` when it is no year in which a reader can have been born.
 */
export function isOldEnough(written: string, now: number): boolean | undefined {
  const year = Number(written.trim());
  if (!Number.isInteger(year) || year < EARLIEST_BIRTH || year > now) return undefined;
  return now - year > AGE_TO_SIGN_IN;
}
