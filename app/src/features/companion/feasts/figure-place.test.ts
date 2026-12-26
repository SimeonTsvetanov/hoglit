import { expect, it } from "vitest";
import { BALL_MIDDLE, ballOf } from "../opening/ball.ts";
import { centreOf, middleOf } from "./figure-place.ts";

const WINDOWS = [
  ["phone", 393, 851],
  ["small phone", 320, 568],
  ["open Fold", 884, 1104],
  ["laptop", 1280, 800],
  ["phone on its side", 851, 393],
] as const;

it.each(WINDOWS)(
  "stands in the middle of a %s, with room for the gift above and the words below",
  (_, w, h) => {
    const { left, top, width, height } = middleOf({ width: w, height: h });
    expect(left + width / 2).toBeCloseTo(w / 2);
    expect(top).toBeGreaterThan(height);
    expect(h - top - height).toBeGreaterThan(h * 0.2);
  },
);

it.each(WINDOWS)(
  "rolls itself up in the very middle of a %s, where the app begins with its ball",
  (_, w, h) => {
    const ball = ballOf(centreOf({ width: w, height: h }));
    expect(ball.left + ball.width / 2).toBeCloseTo(w / 2);
    expect(ball.top + ball.height * BALL_MIDDLE).toBeCloseTo(h / 2);
  },
);
