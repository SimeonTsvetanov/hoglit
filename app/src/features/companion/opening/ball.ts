// The hedgehog rolled up: how large it is, and the way that it bounces home. Only numbers, in CSS pixels of the window.
import type { FlightTarget } from "../../../shell/motion/index.ts";
import { thrownTo } from "./thrown.ts";

/** A place in the window. */
export type Box = Pick<FlightTarget, "left" | "top" | "width" | "height">;

/** The sheet of every drawing of the hedgehog, and the middle of the ball on it. */
const SHEET = { width: 304, height: 376 } as const;
/** The middle of the ball by the height of the sheet, as in opening.css. */
export const BALL_MIDDLE = 222 / SHEET.height;
/** By how much its sheet is lower than the square in which the hedgehog stands beside the book. */
const SIZE = 0.94;
/** Where the hedgehog beside the book and its other drawings touch the ground, by their own heights. */
export const SEAT = { figure: 0.9, ball: 358 / SHEET.height } as const;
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

/** Returns the square with the drawing that stands where the hedgehog sits in this place: the other way round. */
export function figureOf(seated: Box): Box {
  const size = seated.height / SIZE;
  return {
    left: seated.left + (seated.width - size) / 2,
    top: seated.top + seated.height * SEAT.ball - size * SEAT.figure,
    width: size,
    height: size,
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
  const y = isInSight
    ? home.top + home.height * BALL_MIDDLE - ball.top - ball.height * BALL_MIDDLE
    : 0;
  // As a thing that is thrown: it rises over its boat, and falls into it.
  const falls = Math.max(0, y) + (isInSight ? heightOver(ball, home) : ball.height * 0.12);
  return thrownTo({ x, y, size }, falls).map(({ part, ...step }) => ({
    ...step,
    turned: TURNED * part * (x < 0 ? -1 : 1),
  }));
}

/** Returns how high over its boat the ball may rise. The boat is far up, and above the window nobody would see the ball. */
function heightOver(ball: Box, home: Box): number {
  const radius = ((ball.width + home.width) / 4) * 0.9;
  const room = home.top + home.height * BALL_MIDDLE - radius;
  return Math.min(ball.height * 0.4, Math.max(LEAST_FALL, room));
}
