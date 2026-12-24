// Where the hands of the clock on the wall stand.

/** Returns how far the two hands have turned from twelve, in degrees. */
export function handsAt({ hours, minutes }: { readonly hours: number; readonly minutes: number }): {
  readonly hour: number;
  readonly minute: number;
} {
  return { hour: ((hours % 12) + minutes / 60) * 30, minute: minutes * 6 };
}
