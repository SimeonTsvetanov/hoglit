// At which level each of the six ages begins.
import { ageOf } from "@app/core/companion";
import { describe, expect, it } from "vitest";

describe("the age of the hedgehog", () => {
  it.each([
    ["baby", 1, 7],
    ["littleOne", 8, 15],
    ["explorer", 16, 29],
    ["bookLover", 30, 54],
    ["storyteller", 55, 99],
    ["sage", 100, 100],
  ])("is %s from level %i to %i", (age, first, last) => {
    expect(ageOf(first)).toBe(age);
    expect(ageOf(last)).toBe(age);
  });
});
