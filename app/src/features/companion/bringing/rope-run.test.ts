import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type Arrival, pulledTo, pullOn, ROPE_START, type RopeRun, stepsOf } from "./rope-run.ts";

const FRAME = 1 / 60;

/** Lets so many seconds pass. */
function letPass(run: RopeRun, seconds: number, arrival: Arrival, count = 10): RopeRun {
  let now = run;
  for (let passed = 0; passed < seconds; passed += FRAME) now = pullOn(now, FRAME, arrival, count);
  return now;
}

const coming = (part: number): Arrival => ({ part, isThere: false });
const THERE: Arrival = { part: 1, isThere: true };

describe("the rope", () => {
  it("is pulled once for each tenth of the file", () => {
    expect([0, 0.09, 0.1, 0.35, 0.99, 1].map((part) => stepsOf(coming(part), 10))).toEqual([
      0, 0, 1, 3, 9, 9,
    ]);
    expect(stepsOf(THERE, 10)).toBe(10);
  });

  it("rests until the file has made a step, and brings the raft as near as the file is", () => {
    expect(letPass(ROPE_START, 2, coming(0.05))).toMatchObject({ steps: 0, near: 0 });
    const pulled = letPass(ROPE_START, 3, coming(0.3));
    expect(pulled.steps).toBe(3);
    expect(pulled.near).toBeCloseTo(0.3, 2);
  });

  it("lifts the book only when it is on the shelf, however much of it is kept", () => {
    const waiting = letPass(ROPE_START, 10, coming(1));
    expect(waiting).toMatchObject({ steps: 9, liftedAt: undefined });
    expect(letPass(waiting, 2, THERE).liftedAt).toBeDefined();
  });

  it.each([10, 100])("brings a small book in within three seconds, in %i steps", (count) => {
    expect(letPass(ROPE_START, 3, THERE, count).liftedAt).toBeLessThan(3);
  });

  it("counts with the file and never ahead of the raft, and says 100 only for a book that is there", () => {
    const first = pullOn(ROPE_START, FRAME, coming(0.57), 10);
    expect(first.percent).toBeLessThan(5);
    const later = letPass(first, 4, coming(0.57));
    expect(later.percent).toBe(57);
    expect(letPass(later, 0.1, coming(0.61)).percent).toBeGreaterThanOrEqual(57);
    expect(letPass(later, 4, coming(1)).percent).toBe(99);
    expect(letPass(later, 4, THERE).percent).toBe(100);
  });

  it("stands at once where it belongs for a reader who wants no motion", () => {
    expect(pulledTo(coming(0.42), 10)).toMatchObject({ near: 0.4, liftedAt: undefined });
    expect(pulledTo(THERE, 10)).toMatchObject({ near: 1, liftedAt: 0 });
  });

  it("never shows more than there is, but for the little that a spring goes too far", async () => {
    await fc.assert(
      fc.property(
        fc.array(fc.double({ min: 0, max: 0.2, noNaN: true }), { maxLength: 12 }),
        fc.constantFrom(10, 100),
        (pieces, count) => {
          let part = 0;
          let run = ROPE_START;
          for (const piece of pieces) {
            part = Math.min(1, part + piece);
            run = letPass(run, 0.5, coming(part), count);
            expect(run.near).toBeLessThan(part + 0.06);
            expect(run.near).toBeGreaterThan(-0.06);
          }
        },
      ),
    );
  });
});
