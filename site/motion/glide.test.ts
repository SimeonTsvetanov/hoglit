import { describe, expect, it } from "vitest";
import { easeGlide } from "./glide.ts";

describe("easeGlide", () => {
  it("goes from the beginning to the end, never back, and no further", () => {
    const way = Array.from({ length: 21 }, (_, index) => easeGlide(index / 20));
    expect(way[0]).toBe(0);
    expect(way.at(-1)).toBe(1);
    expect(way).toEqual(way.toSorted((a, b) => a - b));
    expect(easeGlide(1.5)).toBe(1);
  });

  it("is past the middle of the way before the middle of the time, and slow at the end", () => {
    expect(easeGlide(0.5)).toBeGreaterThan(0.6);
    expect(1 - easeGlide(0.9)).toBeLessThan(0.01);
  });
});
