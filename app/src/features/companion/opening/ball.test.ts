import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ballOf, type BallStep, type Box, figureOf, wayHome } from "./ball.ts";
import { setTable } from "./set-table.ts";

const phone = { width: 412, height: 915 };
const ball = ballOf(setTable(phone).figure);
const boat: Box = { left: 290, top: 40, width: 90, height: 111 };

/** Where the middle of the ball is after a step. */
const middleOf = (step: BallStep | undefined): readonly [number, number] => [
  ball.left + ball.width / 2 + (step?.x ?? Number.NaN),
  ball.top + (ball.height * 222) / 376 + (step?.y ?? Number.NaN),
];

describe("the way of the ball into the boat", () => {
  it("begins where the hedgehog stood, and ends exactly over the one in the boat, upright", () => {
    const steps = wayHome(ball, boat, phone.width);
    expect(steps[0]).toMatchObject({ x: 0, size: 1, turned: 0 });
    const last = steps.at(-1);
    const [x, y] = middleOf(last);
    expect(x).toBeCloseTo(boat.left + boat.width / 2);
    expect(y).toBeCloseTo(boat.top + (boat.height * 222) / 376);
    expect(ball.width * (last?.size ?? 0)).toBeCloseTo(boat.width);
    expect(Math.abs((last?.turned ?? 1) % 360)).toBe(0);
  });

  it("comes from above, so that it falls into the boat", () => {
    const heights = wayHome(ball, boat, phone.width).map((step) => middleOf(step)[1]);
    expect(Math.min(...heights)).toBeLessThan(heights.at(-1) ?? 0);
  });

  it("does not leave the window at the top on a low and wide one", () => {
    const wide = { width: 1200, height: 800 };
    const own = ballOf(setTable(wide).figure);
    const home: Box = { left: 960, top: 45, width: 130, height: 160 };
    const tops = wayHome(own, home, wide.width).map(
      ({ y, size }) => own.top + (own.height * 222) / 376 + y - (own.width / 2) * size,
    );
    expect(Math.min(...tops)).toBeGreaterThan(-20);
  });

  it("leads out of the window when the boat is not in sight", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 320, max: 3000 }), (width) => {
        const own = ballOf(setTable({ width, height: 800 }).figure);
        for (const home of [undefined, { ...boat, top: -400 }, { ...boat, width: 0 }]) {
          const last = wayHome(own, home, width).at(-1);
          expect(own.left + (last?.x ?? 0)).toBeGreaterThanOrEqual(width);
        }
      }),
    );
  });
});

it("finds the drawing that stands where the hedgehog sits, as the other way round", () => {
  const { figure } = setTable(phone);
  const back = figureOf(ballOf(figure));
  expect(back.left).toBeCloseTo(figure.left);
  expect(back.top).toBeCloseTo(figure.top);
  expect(back.width).toBeCloseTo(figure.width);
});
