import { describe, expect, test } from "vitest";
import { ballOf, SEAT } from "../opening/ball.ts";
import { wayUp } from "./way-up.ts";

const FIGURE = { left: 220, top: 380, width: 180, height: 180 };
const HOME = { left: 230, top: 60, width: 130, height: 160 };

describe("the way of the hedgehog up into its boat", () => {
  test("begins where it stands, and ends on its seat in the boat, as large as there", () => {
    const steps = wayUp(FIGURE, HOME, 393);
    expect(steps[0]?.x).toBeCloseTo(0);
    expect(steps[0]?.y).toBeCloseTo(0);
    expect(steps[0]?.size).toBe(1);
    const end = steps.at(-1) ?? { x: 0, y: 0, size: 0 };
    expect(FIGURE.left + FIGURE.width / 2 + end.x).toBeCloseTo(HOME.left + HOME.width / 2);
    expect(FIGURE.top + FIGURE.height * SEAT.figure + end.y).toBeCloseTo(
      HOME.top + HOME.height * SEAT.ball,
    );
    expect(ballOf(FIGURE).width * end.size).toBeCloseTo(HOME.width);
  });

  test("falls into the boat from above", () => {
    const ys = wayUp(FIGURE, HOME, 393).map(({ y }) => y);
    expect(Math.min(...ys)).toBeLessThan((ys.at(-1) ?? 0) - 10);
  });

  test.each([
    ["no boat", undefined],
    ["a boat that is scrolled away", { ...HOME, top: -200 }],
    ["a boat that is not drawn", { left: 0, top: 0, width: 0, height: 0 }],
  ])("leads out of the window on the right with %s", (_, home) => {
    const end = wayUp(FIGURE, home, 393).at(-1);
    expect(FIGURE.left + (end?.x ?? 0)).toBeGreaterThanOrEqual(393);
  });
});
