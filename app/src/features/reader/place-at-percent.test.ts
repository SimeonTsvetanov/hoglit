import type { Outline } from "@app/core/contracts";
import { expect, it } from "vitest";
import { placeAtPercent } from "./place-at-percent.ts";

/** Two chapters of 100 and 300 letters, and between them one that is only a picture. */
const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [
    { characters: 100, words: 20 },
    { characters: 0, words: 0 },
    { characters: 300, words: 60 },
  ],
  contents: [],
};

it.each([
  [0, { chapter: 0, charactersBefore: 0 }],
  [10, { chapter: 0, charactersBefore: 40 }],
  [25, { chapter: 2, charactersBefore: 0 }],
  [50, { chapter: 2, charactersBefore: 100 }],
  [100, { chapter: 2, charactersBefore: 299 }],
])("finds the letter at %i per cent", (percent, point) => {
  expect(placeAtPercent(OUTLINE, percent)).toEqual(point);
});

it("stays in a book without a letter", () => {
  expect(placeAtPercent({ ...OUTLINE, chapters: [] }, 40)).toEqual({
    chapter: 0,
    charactersBefore: 0,
  });
});
