// Which find comes with which step.
import { describe, expect, it } from "vitest";
import { FINDS, findOfStep, findsBetween, rarityOfStep, stepsUntil } from "./finds.ts";
import released from "./released-finds.json" with { type: "json" };

const YEAR = findsBetween(0, 365);
const ALL = Object.values(FINDS).flat();

describe("the finds", () => {
  it("are the released ones, in the released order: another one would change what readers have found", () => {
    expect(FINDS).toEqual(released.lists);
    expect(YEAR.slice(0, released.firstSteps.length)).toEqual(released.firstSteps);
  });

  it("have a code each", () => {
    expect(new Set(ALL).size).toBe(42);
  });

  it("come one with every step, something seldom each week and a treasure each month", () => {
    expect([1, 6, 7, 29, 30, 35, 210].map(rarityOfStep)).toEqual([
      "common",
      "common",
      "seldom",
      "common",
      "treasure",
      "seldom",
      "treasure",
    ]);
    expect(YEAR).toHaveLength(365);
  });

  it("are all new at first, and all there after 360 steps", () => {
    expect(new Set(YEAR.slice(0, 20)).size).toBe(20);
    expect(new Set(YEAR.slice(0, 359)).size).toBe(41);
    expect(new Set(YEAR.slice(0, 360)).size).toBe(42);
  });

  it("never fail to come, however long somebody reads", () => {
    expect(new Set(findsBetween(100_000, 100_750)).size).toBe(42);
  });

  it("are the same whether one asks for all or for the last ones", () => {
    expect(findsBetween(12, 20)).toEqual(YEAR.slice(12, 20));
    expect(findsBetween(20, 12)).toEqual([]);
    expect(findOfStep(13)).toBe(YEAR[12]);
  });

  it("say how far the next rare one is", () => {
    expect([0, 6, 7, 209].map((steps) => stepsUntil("seldom", steps))).toEqual([7, 1, 7, 8]);
    expect([0, 29, 30].map((steps) => stepsUntil("treasure", steps))).toEqual([30, 1, 30]);
  });
});
