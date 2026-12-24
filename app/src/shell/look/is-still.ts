// Whether anything may move now, and how long. The style files decide it alone, so CSS and our scripts always agree.

/** On a page without a look nothing has asked for stillness. */
const USUAL_MS = 260;

/**
 * Returns how long a short movement of the look lasts now, in milliseconds: 0 when nothing may move. For what is moved by a
 * script and not by a style file. Ask before a movement begins, not in every frame, as with {@link isStill}.
 */
export function shortTime(): number {
  const written = getComputedStyle(document.documentElement).getPropertyValue("--look-time-short");
  const time = Number.parseFloat(written);
  if (Number.isNaN(time)) return USUAL_MS;
  return written.trim().endsWith("ms") ? time : time * 1000; // a browser may write 260ms as 0.26s
}

/**
 * Says whether nothing may move: the reader has asked for less motion, or the look has no time for it.
 *
 * Asked anew each time, because both can change while the app is open. Ask before a movement begins, not in every frame:
 * the browser may have to work out all styles for the answer.
 */
export function isStill(): boolean {
  return shortTime() === 0;
}
