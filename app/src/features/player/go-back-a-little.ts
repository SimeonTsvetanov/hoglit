// How far a recording goes back when it is taken up again, so that the listener finds the thread. The rule: nothing after less
// than a minute, 5 seconds up to an hour, 15 seconds up to a day, and 30 seconds after that.

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Returns the seconds to go back after a pause. A clock that was set back counts as no pause. */
export function secondsToGoBack(pauseMs: number): number {
  if (pauseMs < MINUTE_MS) return 0;
  if (pauseMs < HOUR_MS) return 5;
  return pauseMs < DAY_MS ? 15 : 30;
}
