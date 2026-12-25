// The marks of the sentence that is said, and what they tell about the page.
import type { ChapterText } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { findSeenPart, marksOf } from "./spoken-marks.ts";

const words = "She took down a jar from one of the shelves as she passed; it was empty. ";
const text: ChapterText = { text: `Down. ${words}Well!`, lines: [], language: "en" };
const sentence = { chapter: 0, from: 6, to: 6 + words.trimEnd().length, words: words.trimEnd() };
const ids = marksOf(text, sentence).map(({ id }) => id);

describe("the marks of a sentence", () => {
  it("are one with a colour, and points from its first letter to its last", () => {
    const [spoken, ...points] = marksOf(text, sentence);
    expect(spoken).toMatchObject({ tone: "spoken", isOnlySeen: true });
    expect(points.length).toBeGreaterThan(2);
    expect(points.at(0)?.from.charactersBefore).toBe(sentence.from);
    expect(points.at(-1)?.from.charactersBefore).toBe(sentence.to - 1);
    expect(points.every(({ tone }) => tone === undefined)).toBe(true);
  });

  it("tell that all of it is on the page", () => {
    expect(findSeenPart(text, sentence, ids)).toEqual({
      hasStart: true,
      hasAny: true,
      leavesAt: undefined,
    });
  });

  it("tell where it leaves the page", () => {
    const { hasStart, leavesAt = 0 } = findSeenPart(text, sentence, ids.slice(0, 3));
    expect(hasStart).toBe(true);
    expect(leavesAt).toBeGreaterThan(0.3);
    expect(leavesAt).toBeLessThan(1);
  });

  it("tell that nothing of it is there, beside the marks of others", () => {
    expect(findSeenPart(text, sentence, ["n1"])).toMatchObject({ hasStart: false, hasAny: false });
  });

  it("are two points for a word of two letters, and one for a single letter", () => {
    const tiny = { chapter: 0, from: 0, to: 1, words: "D" };
    expect(marksOf(text, tiny)).toHaveLength(2);
    expect(marksOf(text, { ...tiny, to: 2, words: "Do" })).toHaveLength(3);
  });
});
