import { describe, expect, it } from "vitest";
import { isOldEnough } from "./old-enough.ts";

describe("isOldEnough", () => {
  it.each([
    ["1986", true],
    [" 2009 ", true],
    ["2010", false], // 16 this year, and nobody knows whether already
    ["2015", false],
  ])("judges %s in 2026: %s", (written, expected) => {
    expect(isOldEnough(written, 2026)).toBe(expected);
  });

  it.each(["", "86", "2027", "1899", "1986.5", "nineteen"])("takes %j for no year", (written) => {
    expect(isOldEnough(written, 2026)).toBeUndefined();
  });
});
