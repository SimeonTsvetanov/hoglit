import type { ChapterText, Outline } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { describeFound, type FoundLine } from "./describe-found.ts";

const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [{ characters: 400, words: 80 }],
  contents: [
    { title: "One", depth: 0, chapter: 0, charactersBefore: 5 },
    { title: "Two", depth: 0, chapter: 0, charactersBefore: 200 },
  ],
};

/** Describes the first place of some words in paragraphs that follow each other without a space. */
function describeWords(paragraphs: readonly string[], words: string): FoundLine {
  const text = paragraphs.join("");
  const lines = paragraphs.map((_, index) => paragraphs.slice(0, index).join("").length);
  const chapter: ChapterText = { text, lines, language: "en" };
  const from = text.indexOf(words);
  return describeFound({ chapter: 0, from, to: from + words.length }, chapter, OUTLINE);
}

describe("describeFound", () => {
  it("shows the words with the rest of their paragraph, and nothing of its neighbours", () => {
    const { before, words, after } = describeWords(
      ["CHAPTER I.", "The sea  was\ncalm that day.", "Then it rose."],
      "was",
    );
    expect([before, words, after]).toEqual(["The sea ", "was", " calm that day."]);
  });

  it("cuts a long paragraph between two words, on both sides", () => {
    const { before, after } = describeWords(
      [`${"left ".repeat(40)}sea${" right".repeat(40)}`],
      "sea",
    );
    expect(before).toMatch(/^…(left )+$/);
    expect(after).toMatch(/^( right)+…$/);
    expect(before.length + after.length).toBeLessThan(125);
  });

  it("reaches over a new line when the words do", () => {
    const { before, words, after } = describeWords(["CHAPTER I", "Down the hole", "End"], "IDown");
    expect([before, words, after]).toEqual(["CHAPTER ", "IDown", " the hole"]);
  });

  it("shows no soft hyphen, and counts none in the place", () => {
    const { words, from } = describeWords(
      ["The wa\u00adter and the har\u00adbour"],
      "har\u00adbour",
    );
    expect(words).toBe("harbour");
    expect(from.charactersBefore).toBe("The water and the ".length);
  });

  it("knows in which entry of the contents it stands, and before the first one in none", () => {
    expect(describeWords(["sea", "x".repeat(300)], "sea").entry).toBeUndefined();
    expect(describeWords(["x".repeat(20), "sea"], "sea").entry).toBe(0);
    expect(describeWords(["x".repeat(300), "sea"], "sea").entry).toBe(1);
  });
});
