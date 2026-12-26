// The hedgehog rolled up: how large it is, and the way that it bounces home. Only numbers, in CSS pixels of the window.
import type { FlightTarget } from "../../../shell/motion/index.ts";

/** A place in the window. */
export type Box = Pick<FlightTarget, "left" | "top" | "width" | "height">;

/** The sheet of every drawing of the hedgehog, and the middle of the ball on it. */
const SHEET = { width: 304, height: 376 } as const;
/** The middle of the ball by the height of the sheet, as in opening.css. */
const MIDDLE = 222 / SHEET.height;
/** By how much its sheet is lower than the square in which the hedgehog stands beside the book. */
const SIZE = 0.94;
/** Where both of them touch the ground, by their own heights. */
const SEAT = { figure: 0.9, ball: 358 / SHEET.height } as const;
/** In how many straight pieces the way is drawn. */
const PIECES = 16;
/** How often it turns until it is home, in degrees: whole turns, so that it lies there upright. */
const TURNED = 720;

/** So deep it falls into its boat at least, even when that costs it a little of its head. */
const LEAST_FALL = 14;

/** How the ball lies at one moment, from its place beside the book. */
export interface BallStep {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly turned: number;
}

/** Returns the place of the ball where the hedgehog has just stood. */
export function ballOf(figure: Box): Box {
  const height = figure.height * SIZE;
  const width = (height * SHEET.width) / SHEET.height;
  return {
    left: figure.left + (figure.width - width) / 2,
    top: figure.top + figure.height * SEAT.figure - height * SEAT.ball,
    width,
    height,
  };
}

/**
 * Lists the steps of its way.
 *
 * @param home - The place of the hedgehog in its boat. When that is not in sight, the ball rolls out of the window on the right.
 */
export function wayHome(
  ball: Box,
  home: Box | undefined,
  windowWidth: number,
): readonly BallStep[] {
  const isInSight = home !== undefined && home.width > 0 && home.top + home.height > 0;
  const size = isInSight ? home.width / ball.width : 1;
  // Both are turned and made smaller round the middle of the ball, so its middle has to come to that of the other.
  const x = isInSight
    ? home.left + home.width / 2 - ball.left - ball.width / 2
    : windowWidth - ball.left + ball.width;
  const y = isInSight ? home.top + home.height * MIDDLE - ball.top - ball.height * MIDDLE : 0;
  // As a thing that is thrown: it rises over its boat, and falls into it.
  const falls = Math.max(0, y) + (isInSight ? heightOver(ball, home) : ball.height * 0.12);
  const rises = falls - y;
  const top = Math.sqrt(rises) / (Math.sqrt(rises) + Math.sqrt(falls));
  return Array.from({ length: PIECES + 1 }, (_, at) => {
    const part = at / PIECES;
    return {
      x: x * part,
      y: rises * ((part - top) / top) ** 2 - rises,
      size: 1 + (size - 1) * part,
      turned: TURNED * part * (x < 0 ? -1 : 1),
    };
  });
}

/** Returns how high over its boat the ball may rise. The boat is far up, and above the window nobody would see the ball. */
function heightOver(ball: Box, home: Box): number {
  const radius = ((ball.width + home.width) / 4) * 0.9;
  const room = home.top + home.height * MIDDLE - radius;
  return Math.min(ball.height * 0.4, Math.max(LEAST_FALL, room));
}
