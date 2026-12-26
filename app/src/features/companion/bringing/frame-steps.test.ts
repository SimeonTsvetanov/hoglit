import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FISHING_START, fishOn } from "./fishing-run.ts";
import { LONGEST_STEP, MOST_AT_ONCE, stepsFor } from "./frame-steps.ts";

const sum = (steps: readonly number[]): number => steps.reduce((all, one) => all + one, 0);

describe("the steps of a scene between two frames", () => {
  it("make up the whole time, and none is too long for the springs", async () => {
    await fc.assert(
      fc.property(fc.double({ min: 0, max: MOST_AT_ONCE, noNaN: true }), (seconds) => {
        const steps = stepsFor(seconds);
        expect(sum(steps)).toBeCloseTo(seconds);
        expect(Math.max(...steps)).toBeLessThanOrEqual(LONGEST_STEP + 1e-6);
      }),
    );
  });

  it("leave out most of a long time in the background", () => {
    expect(sum(stepsFor(3600))).toBeCloseTo(MOST_AT_ONCE);
  });

  it("let the book be caught as soon with four frames a second as with sixty", () => {
    const caughtAfter = (frame: number): number => {
      let [run, clock] = [FISHING_START, 0];
      while (run.liftedAt === undefined && clock < 60) {
        clock += frame;
        for (const step of stepsFor(frame)) run = fishOn(run, step, { part: 1, isThere: true });
      }
      return clock;
    };
    expect(caughtAfter(1 / 4)).toBeLessThan(caughtAfter(1 / 60) + 0.5);
  });
});
