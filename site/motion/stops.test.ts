import { describe, expect, it } from "vitest";
import { findNearestStop, findNextStop, scrollsFreely } from "./stops.ts";

const STOPS = [0, 900, 1800, 2900];

describe("findNextStop", () => {
  it.each([
    { from: 0, way: 1, to: 900 },
    { from: 899.5, way: 1, to: 1800 }, // a browser that rounds stands on the stop already
    { from: 950, way: 1, to: 1800 },
    { from: 950, way: -1, to: 900 },
    { from: 900.4, way: -1, to: 0 },
    { from: 3500, way: -1, to: 2900 },
  ] as const)("leads from $from to $to", ({ from, way, to }) => {
    expect(findNextStop(STOPS, from, way)).toBe(to);
  });

  it("leads nowhere past the ends", () => {
    expect(findNextStop(STOPS, 0, -1)).toBeUndefined();
    expect(findNextStop(STOPS, 2900, 1)).toBeUndefined();
  });
});

describe("findNearestStop", () => {
  it("finds the one above as well as the one below", () => {
    expect(findNearestStop(STOPS, 1100)).toBe(900);
    expect(findNearestStop(STOPS, 1700)).toBe(1800);
    expect(findNearestStop([], 1700)).toBeUndefined();
  });
});

describe("scrollsFreely", () => {
  it.each([
    { where: "between the pictures", from: 900, push: 100, free: false },
    { where: "down from the last stop", from: 2900, push: 100, free: true },
    { where: "far below it", from: 4000, push: -100, free: true },
    { where: "back over it", from: 2950, push: -100, free: false },
    { where: "up from it", from: 2900, push: -10, free: false },
  ])("says $free $where", ({ from, push, free }) => {
    expect(scrollsFreely(STOPS, from, push)).toBe(free);
  });

  it("leaves a page without stops alone", () => {
    expect(scrollsFreely([], 300, 100)).toBe(true);
  });
});
