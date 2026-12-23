// At which level each of the six ages begins.
import { ageOf } from "@app/core/companion";
import { describe, expect, it } from "vitest";

describe("the age of the hedgehog", () => {
  it.each([
    ["baby", 1, 9],
    ["littleOne", 10, 24],
    ["explorer", 25, 44],
    ["bookLover", 45, 69],
    ["storyteller", 70, 99],
    ["sage", 100, 100],
  ])("is %s from level %i to %i", (age, first, last) => {
    expect(ageOf(first)).toBe(age);
    expect(ageOf(last)).toBe(age);
  });
});
