import { describe, expect, it } from "vitest";
import { readAt } from "./between.ts";
import { easedBy, timeOf } from "./eased.ts";
import { leapUntil } from "./leap-on.ts";
import { setTable } from "./set-table.ts";
import { leapWith } from "./swing.ts";

const steps = leapWith(setTable({ width: 412, height: 915 }));
const curve = [0.5, 0.05, 0.35, 1] as const;

describe("a way read between its steps", () => {
  it("gives a step at its own moment, and the middle between two steps half-way", () => {
    const last = steps.length - 1;
    expect(readAt(steps, 3 / last, ({ y }) => y)).toBeCloseTo(steps[3]?.y ?? Number.NaN);
    const middle = ((steps[3]?.y ?? Number.NaN) + (steps[4]?.y ?? Number.NaN)) / 2;
    expect(readAt(steps, 3.5 / last, ({ y }) => y)).toBeCloseTo(middle);
  });

  it("stays at its ends beyond them, and is nowhere without a step", () => {
    expect(readAt(steps, -1, ({ x }) => x)).toBe(steps[0]?.x);
    expect(readAt(steps, 2, ({ x }) => x)).toBe(steps.at(-1)?.x);
    expect(readAt([], 0.5, () => 1)).toBe(0);
  });
});

describe("the leap written out moment by moment", () => {
  it("has a moment for every step that it reaches, so that it turns where the leap turns", () => {
    const eased = easedBy(curve);
    const moments = leapUntil(steps, { duration: 500, curve, until: 360 });
    const reached = steps.filter((_, at) => timeOf(eased, at / (steps.length - 1)) * 500 < 360);
    expect(reached.length).toBeGreaterThan(8);
    for (const step of reached) {
      expect(moments.some(({ x, y }) => Math.hypot(x - step.x, y - step.y) < 1e-3)).toBe(true);
    }
  });

  it("is the whole leap when it is not broken off", () => {
    const moments = leapUntil(steps, { duration: 500, curve, until: 500 });
    expect(moments[0]).toMatchObject({ part: 0, x: steps[0]?.x });
    expect(moments[0]?.lean).toBeCloseTo(0);
    expect(moments.at(-1)?.part).toBe(1);
    expect(moments.at(-1)?.x).toBeCloseTo(steps.at(-1)?.x ?? Number.NaN);
    expect(moments.at(-1)?.y).toBeCloseTo(0);
  });

  it("is at every moment where the easing has the leap by then", () => {
    const eased = easedBy(curve);
    const moments = leapUntil(steps, { duration: 500, curve, until: 360 });
    expect(moments.at(-1)?.part).toBe(1);
    for (const { part, x, y, lean } of moments) {
      const done = eased((part * 360) / 500);
      expect(x).toBeCloseTo(readAt(steps, done, (step) => step.x));
      expect(y).toBeCloseTo(readAt(steps, done, (step) => step.y));
      expect(lean).toBeCloseTo(readAt(steps, done, (step) => step.lean));
    }
  });

  it("leaves no piece between two moments that a screen could show as a corner", () => {
    const moments = leapUntil(steps, { duration: 500, curve, until: 360 });
    const eased = easedBy(curve);
    // Half-way between two moments the straight piece is less than a quarter of a pixel from the leap itself.
    for (const [at, moment] of moments.slice(1).entries()) {
      const before = moments[at];
      const half = eased((((before?.part ?? 0) + moment.part) / 2) * (360 / 500));
      const [x, y] = [((before?.x ?? 0) + moment.x) / 2, ((before?.y ?? 0) + moment.y) / 2];
      expect(Math.abs(x - readAt(steps, half, (step) => step.x))).toBeLessThan(0.25);
      expect(Math.abs(y - readAt(steps, half, (step) => step.y))).toBeLessThan(0.25);
    }
  });
});
