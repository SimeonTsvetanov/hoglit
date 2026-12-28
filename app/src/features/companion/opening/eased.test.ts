import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type Curve, easedBy, written } from "./eased.ts";

describe("an easing as numbers", () => {
  it("is written as the browser reads it", () => {
    expect(written([0.5, 0.05, 0.35, 1])).toBe("cubic-bezier(0.5, 0.05, 0.35, 1)");
  });

  it("begins at 0 and ends at 1, also beyond the time", () => {
    const eased = easedBy([0.5, 0.05, 0.35, 1]);
    expect([eased(-1), eased(0), eased(1), eased(2)]).toEqual([0, 0, 1, 1]);
  });

  it("is the time itself on a straight curve", async () => {
    const straight = easedBy([1 / 3, 1 / 3, 2 / 3, 2 / 3]);
    await fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (time) => {
        expect(straight(time)).toBeCloseTo(time, 6);
      }),
    );
  });

  it("gives what the browser gives for `ease-in-out`, which is the same from both ends", () => {
    const curve: Curve = [0.42, 0, 0.58, 1];
    const eased = easedBy(curve);
    expect(eased(0.5)).toBeCloseTo(0.5, 6);
    expect(eased(0.25)).toBeCloseTo(0.1291, 3);
    expect(eased(0.25) + eased(0.75)).toBeCloseTo(1, 6);
  });

  it("never goes back on a curve that does not", async () => {
    const eased = easedBy([0.5, 0.05, 0.35, 1]);
    await fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (one, other) => {
          const [early, late] = [Math.min(one, other), Math.max(one, other)];
          expect(eased(late)).toBeGreaterThanOrEqual(eased(early) - 1e-9);
        },
      ),
    );
  });
});
