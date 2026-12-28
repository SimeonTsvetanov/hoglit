import { describe, expect, it } from "vitest";
import {
  BITE,
  CAST,
  caughtAt,
  FISHING_START,
  type FishingRun,
  fishOn,
  isFighting,
  nibbleAt,
  swingAt,
} from "./fishing-run.ts";

const FRAME = 1 / 60;

function letPass(run: FishingRun, seconds: number, isThere: boolean): FishingRun {
  let now = run;
  for (let passed = 0; passed < seconds; passed += FRAME) {
    now = fishOn(now, FRAME, { part: 0, isThere });
  }
  return now;
}

describe("the fishing", () => {
  it("waits as long as the file takes, and something nibbles now and then", () => {
    const waiting = letPass(FISHING_START, 30, false);
    expect(waiting).toMatchObject({ bitAt: undefined, liftedAt: undefined });
    const nibbles = Array.from({ length: 1800 }, (_, frame) =>
      nibbleAt({ ...FISHING_START, time: frame * FRAME }),
    );
    expect(Math.max(...nibbles)).toBeGreaterThan(0.9);
    expect(nibbles.filter((one) => one > 0).length).toBeLessThan(nibbles.length / 10);
  });

  it("lets the float lie on the water before the book bites, also when it is there at once", () => {
    const bitten = letPass(FISHING_START, CAST.lands + 0.5, true);
    expect(bitten.bitAt).toBeGreaterThan(CAST.lands);
  });

  it("fights for a moment, and then the book is out", () => {
    const waiting = letPass(FISHING_START, 5, false);
    expect(isFighting(letPass(waiting, BITE.fights + 0.1, true))).toBe(true);
    const caught = letPass(waiting, BITE.lifted + 0.1, true);
    expect(caught.liftedAt).toBeDefined();
    expect(isFighting(caught)).toBe(false);
  });

  it("counts what is there, runs up to it, and says 100 only when the book is out", () => {
    let run = fishOn(FISHING_START, FRAME, { part: 0.4, isThere: false });
    expect(run.percent).toBeLessThan(3);
    for (let frame = 0; frame < 60; frame += 1) {
      run = fishOn(run, FRAME, { part: 0.4, isThere: false });
    }
    expect(run.percent).toBe(40);
    // It never goes back, whatever the import says.
    expect(fishOn(run, FRAME, { part: 0.1, isThere: false }).percent).toBe(40);
    const bitten = letPass(run, BITE.lifted, true);
    expect(bitten).toMatchObject({ percent: 99, liftedAt: undefined });
    expect(letPass(bitten, 1, true).percent).toBe(100);
  });

  it("swings the rod back, then forward, and holds it still", () => {
    expect(swingAt(0.6)).toBeCloseTo(34, 0);
    expect(swingAt(CAST.forward)).toBeLessThan(-10);
    expect(swingAt(5)).toBeCloseTo(0, 5);
  });

  it("shows a reader who wants no motion either the float or the book", () => {
    expect(caughtAt({ part: 0.5, isThere: false })).toMatchObject({
      bitAt: undefined,
      percent: 50,
    });
    expect(caughtAt({ part: 1, isThere: true })).toMatchObject({ liftedAt: 0, percent: 100 });
  });
});
