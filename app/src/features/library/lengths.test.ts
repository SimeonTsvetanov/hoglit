import type { Outline } from "@app/core/contracts";
import { learnSpeed, secondsToRead } from "@app/core/sessions";
import { expect, it } from "vitest";
import { measureLengths } from "./lengths.ts";

/** Two short chapters and a long one, of 100 characters for every 20 words. */
const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [
    { characters: 1_000, words: 200 },
    { characters: 1_000, words: 200 },
    { characters: 50_000, words: 10_000 },
  ],
  contents: [],
};
const FIRST_SPEED = learnSpeed([]);
const BOOK = { id: "a", bookId: "a", medium: "text", format: "epub", outline: OUTLINE } as const;
const RECORDING = {
  id: "b",
  bookId: "b",
  medium: "audio",
  format: "mp3",
  recording: { seconds: 40_000, chapters: [], parts: [] },
} as const;

it("measures a book that nobody has opened from its first word", () => {
  expect(measureLengths([BOOK], [], []).get("a")).toBe(secondsToRead(10_400, FIRST_SPEED));
});

it("measures from the place of the reader on", () => {
  const locator = {
    chapter: 2,
    charactersBefore: 25_000,
    countingRule: 1,
    around: { before: "", after: "" },
    progress: 0.5,
  } as const;
  const left = measureLengths([BOOK], [{ id: "a", locator, movedAt: 1 }], []).get("a");
  expect(left).toBe(secondsToRead(5_000, FIRST_SPEED));
});

it("takes from a recording what was heard, and never less than nothing", () => {
  const placeAt = (secondsBefore: number) => ({
    id: "b",
    locator: {
      chapter: 0,
      charactersBefore: 0,
      countingRule: 1,
      around: { before: "", after: "" },
      progress: 0,
      secondsBefore,
    },
    movedAt: 1,
  });
  expect(measureLengths([RECORDING], [placeAt(10_000)], []).get("b")).toBe(30_000);
  expect(measureLengths([RECORDING], [placeAt(50_000)], []).get("b")).toBe(0);
});

it("knows nothing of a book whose text nobody has counted", () => {
  expect(measureLengths([{ ...BOOK, outline: undefined }], [], []).size).toBe(0);
});
