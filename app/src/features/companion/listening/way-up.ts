// The way of the hedgehog between its boat and a cover on the table. Only numbers, in CSS pixels of the window.
import { ballOf, type Box, SEAT } from "../opening/ball.ts";
import { thrownTo, type ThrownStep } from "../opening/thrown.ts";

/** So deep it falls into its boat, by its own height beside the cover, and no less than so many pixels. */
const FALL = 0.3;
const LEAST_FALL = 14;

/**
 * Lists the steps of its leap up into its boat. Backwards they are its way down.
 *
 * @param figure - Where it stands beside the cover. Its seat stays its seat while it gets smaller.
 * @param home - Its picture in the boat. When that is not in sight, it leaps out of the window on the right.
 */
export function wayUp(
  figure: Box,
  home: Box | undefined,
  windowWidth: number,
): readonly ThrownStep[] {
  const fall = figure.height * FALL;
  if (home === undefined || home.width === 0 || home.top + home.height <= 0) {
    return thrownTo({ x: windowWidth - figure.left + figure.width * 0.2, y: 0, size: 1 }, fall);
  }
  const x = home.left + home.width / 2 - figure.left - figure.width / 2;
  const y = home.top + home.height * SEAT.ball - (figure.top + figure.height * SEAT.figure);
  // Its boat is far up, and above the window nobody would see it.
  const over = Math.min(fall, Math.max(LEAST_FALL, home.top * 0.5));
  return thrownTo({ x, y, size: home.width / ballOf(figure).width }, Math.max(0, y) + over);
}
