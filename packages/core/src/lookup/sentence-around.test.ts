// Which sentence is kept with a word.
import { describe, expect, it } from "vitest";
import type { ChapterText } from "../contracts/index.ts";
import { sentenceAround } from "./sentence-around.ts";

const chapterOf = (text: string, lines: readonly number[] = [0]): ChapterText => ({
  text,
  lines,
  language: "en",
});

describe("the sentence around a word", () => {
  it("is the one in which it stands", () => {
    const text = "The sea was calm. A rabbit ran by. Nobody saw it.";
    expect(sentenceAround(chapterOf(text), text.indexOf("rabbit"))).toBe("A rabbit ran by.");
  });

  it("does not go over the end of a paragraph", () => {
    const text = "Chapter oneThe sea was calm.";
    expect(sentenceAround(chapterOf(text, [0, 11]), 0)).toBe("Chapter one");
    expect(sentenceAround(chapterOf(text, [0, 11]), 15)).toBe("The sea was calm.");
  });

  it("is found by the counted letters, and shows no soft hyphen and no new line", () => {
    expect(sentenceAround(chapterOf("One. The rab\u00adbit\n  ran."), 9)).toBe("The rabbit ran.");
  });

  it("is cut at whole words around the word when it is very long", () => {
    const text = `${"before ".repeat(80)}rabbit${" after".repeat(80)}.`;
    const sentence = sentenceAround(chapterOf(text), text.indexOf("rabbit"));
    expect(sentence).toMatch(/^…before .*before rabbit after.* after…$/);
    expect(sentence.length).toBeLessThanOrEqual(302);
  });
});
