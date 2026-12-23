// Whether anything may move now. The style files decide it alone, so CSS and the frame loop always agree.

/**
 * Says whether nothing may move: the reader has asked for less motion, or the look has no time for it.
 *
 * Asked anew each time, because both can change while the app is open. Ask before a movement begins, not in every frame:
 * the browser may have to work out all styles for the answer.
 */
export function isStill(): boolean {
  const time = getComputedStyle(document.documentElement).getPropertyValue("--look-time-short");
  return Number.parseFloat(time) === 0;
}
