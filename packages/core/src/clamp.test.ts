import { describe, expect, it } from "vitest";
import { clamp } from "./clamp.ts";

describe("clamp", () => {
  const limits = { min: 0, max: 10 };

  it.each([
    { name: "inside the limits", value: 4, expected: 4 },
    { name: "below the smallest", value: -1, expected: 0 },
    { name: "above the largest", value: 11, expected: 10 },
    { name: "on the smallest", value: 0, expected: 0 },
    { name: "on the largest", value: 10, expected: 10 },
    { name: "endlessly small", value: -Infinity, expected: 0 },
    { name: "endlessly large", value: Infinity, expected: 10 },
    { name: "not a number", value: Number.NaN, expected: Number.NaN },
  ])("$name: $value → $expected", ({ value, expected }) => {
    expect(clamp(value, limits)).toBe(expected);
  });

  it("accepts equal limits: the only allowed value is returned", () => {
    expect(clamp(7, { min: 3, max: 3 })).toBe(3);
  });

  it.each([
    { name: "no upper limit", value: 1e9, min: 0, max: Infinity, expected: 1e9 },
    { name: "no lower limit", value: -1e9, min: -Infinity, max: 0, expected: -1e9 },
  ])("accepts an open side ($name)", ({ value, min, max, expected }) => {
    expect(clamp(value, { min, max })).toBe(expected);
  });

  it.each([
    { name: "swapped", min: 10, max: 0 },
    { name: "without a smallest number", min: Number.NaN, max: 0 },
    { name: "without a largest number", min: 0, max: Number.NaN },
  ])("refuses limits that are $name", ({ min, max }) => {
    expect(() => clamp(4, { min, max })).toThrow(RangeError);
  });

  it("says which limits were refused", () => {
    expect(() => clamp(4, { min: 10, max: 0 })).toThrow("got min 10 and max 0");
  });
});
