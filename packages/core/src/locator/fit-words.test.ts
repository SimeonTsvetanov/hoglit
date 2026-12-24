// Where changed words still fit a text, and in how many letters they differ.
import { describe, expect, it } from "vitest";
import { type Fit, fitWords } from "./fit-words.ts";

/** Lays words along a text. A "|" shows the place in both, so that nobody has to count. */
function fit(words: string, text: string): { readonly found: Fit; readonly place: number } {
  const [before = "", after = ""] = words.split("|");
  return {
    found: fitWords(text.replace("|", ""), { before, after }),
    place: text.indexOf("|"),
  };
}

describe("fitWords", () => {
  it.each([
    ["the same words", "and the old |cat slept on the sofa there", 0],
    ["another letter", "the odd |cat slept on the sofa", 1],
    ["a word left out", "the |cat slept on the sofa", 4],
    ["a word added after the place", "the old |cat has slept on the sofa", 4],
    ["a word added in front of the place", "the old grey |cat slept on the sofa", 5],
    ["another word at the place", "the old |dog slept on the sofa", 3],
    ["a longer word at the place", "the old |hedgehog slept on the sofa", 8],
    ["other words on both sides of the place", "the red |dog slept on the sofa", 5],
    ["no space in front of the place any more", "the old-|cat slept on the sofa", 5],
  ])("finds the place with %s", (_what, text, differences) => {
    const { found, place } = fit("the old |cat slept on the sofa", text);
    expect(found).toEqual({ differences, place });
  });

  it("finds it at the beginning of a word, and not at the space before it, when both words are new", () => {
    const { found, place } = fit("he sat in the |garden and read", "he sat in his |chair and read");
    expect(found).toEqual({ differences: 9, place });
  });

  it.each([
    ["at the end of the words", "the old cat|", "on the odd cat|"],
    ["in front of the words", "|the old cat", "on |the odd cat"],
  ])("finds a place %s", (_what, words, text) => {
    const { found, place } = fit(words, text);
    expect(found).toEqual({ differences: 1, place });
  });

  it("counts every letter of the words when there is no text", () => {
    expect(fitWords("", { before: "the ", after: "cat" })).toEqual({ differences: 11, place: 0 });
  });
});
