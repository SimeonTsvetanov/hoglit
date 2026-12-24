// The words around a place are found when some of them have changed, up to a limit. Tested through the door of the module.
import { findPlace, writeLocator } from "@app/core/locator";
import { describe, expect, it } from "vitest";
import { ALICE, OFFSET, WRITTEN } from "./test/written-place.ts";

/** Where the 100 characters begin that were kept around the place. */
const KEPT = OFFSET - WRITTEN.around.before.length;

/** Puts a letter that no English text has in the place of some, by their distance from an offset. */
function changeLetters(text: string, offset: number, distances: readonly number[]): string {
  const letters = text.split("");
  for (const distance of distances) letters[offset + distance] = "ж";
  return letters.join("");
}

describe("findPlace, when some of the words have changed", () => {
  it.each([
    ["after the place", "Would the fall", "Would this long fall"],
    ["at the place", "Down, down, down. Would", "Deeper and deeper. Would"],
    ["to longer ones on the right", "fall never", "fall ever and ever and not one minute"],
  ])("finds words that changed %s", (_what, old, changed) => {
    const text = ALICE.replace(old, changed);
    expect(text).not.toBe(ALICE);
    expect(findPlace(text, WRITTEN)).toEqual({ offset: OFFSET, words: "changed" });
  });

  it("finds them also far away from the count", () => {
    const text = ALICE.replace("Would the fall", "Would this fall");
    const found = findPlace(text, { ...WRITTEN, charactersBefore: 0, progress: 0 });
    expect(found).toEqual({ offset: OFFSET, words: "changed" });
  });

  it("finds them far away by their last snippet, when it alone is still whole", () => {
    const near = ALICE.slice(OFFSET - 40, OFFSET + 40);
    const text = ALICE.replace(near, near.replace(/[aeo]/g, "ж"));
    const found = findPlace(text, { ...WRITTEN, charactersBefore: 0 });
    expect(found).toEqual({ offset: OFFSET, words: "changed" });
  });

  it("finds them near the count when no snippet of them is whole", () => {
    const text = ALICE.replaceAll("o", "ó").replaceAll("e", "é");
    expect(findPlace(text, WRITTEN)).toEqual({ offset: OFFSET, words: "changed" });
  });

  it.each([
    ["more", `${"x".repeat(40)}${ALICE}`, 40],
    ["fewer", ALICE.slice(40), -40],
  ])(
    "finds them by the count alone behind 40 letters %s, a quarter of them changed",
    (_what, text, moved) => {
      const everyFourth = Array.from({ length: 25 }, (_, index) => index * 4);
      const found = findPlace(changeLetters(text, KEPT + moved, everyFourth), WRITTEN);
      expect(found).toEqual({ offset: OFFSET + moved, words: "changed" });
    },
  );

  it("looks for each snippet near its own spot, not near that of the first", () => {
    const words = ALICE.slice(KEPT, KEPT + 100);
    const last = words.slice(80);
    // Only the last snippet is whole. It stands twice: alone, 150 letters in front of the count, and with its words.
    const text =
      ".".repeat(850) + last + ".".repeat(230) + changeLetters(words, 0, [0, 25, 45, 65]);
    const found = findPlace(text, { ...WRITTEN, charactersBefore: 1040 });
    expect(found).toEqual({ offset: 1140, words: "changed" });
  });

  it.each([
    ["first", 1, 96],
    ["last", 96, 1],
  ])(
    "takes of two that are equally like them the nearer one, changed in one of its %s letters",
    (_where, inNearer, inOther) => {
      const foreword = "A new foreword, longer than forty letters of the text.\n";
      const nearer = changeLetters(ALICE, KEPT, [inNearer]);
      const found = findPlace(
        `${foreword}${nearer}\n${changeLetters(ALICE, KEPT, [inOther])}`,
        WRITTEN,
      );
      expect(found).toEqual({ offset: OFFSET + foreword.length, words: "changed" });
    },
  );

  // Letters of `ALICE` that are spread so that no snippet stays whole. 30 of the 100 may be different. The space in front of
  // the place is none of them, because without it the place no longer begins a word, and that counts for more.
  it.each([
    [30, "changed"],
    [31, "gone"],
  ])("calls words of which %i letters in 100 are different %s", (count, words) => {
    const everyThird = Array.from({ length: count }, (_, index) => index * 3 + 1);
    expect(findPlace(changeLetters(ALICE, KEPT, everyThird), WRITTEN).words).toBe(words);
  });

  it("does not take a sentence that shares a few words for one that is gone", () => {
    const offset = ALICE.indexOf("very soon finished it off");
    const locator = writeLocator(ALICE, { chapter: 1, offset });
    const text = ALICE.slice(0, offset - 50) + ALICE.slice(offset + 70);
    expect(text).toContain("very soon finished off the cake");
    expect(findPlace(text, locator).words).toBe("gone");
  });
});

describe("findPlace, at the beginning of a chapter with changed words", () => {
  const beginning = writeLocator(ALICE, { chapter: 1, offset: 0 });
  const changed = ALICE.replace("CHAPTER I.", "CHAPTER 1.");

  it.each([
    ["stays there behind a new title of 40 letters", 40, 0],
    ["moves behind 41 new letters", 41, 41],
  ])("%s", (_what, newLetters, offset) => {
    const found = findPlace("x".repeat(newLetters) + changed, beginning);
    expect(found).toEqual({ offset, words: "changed" });
  });

  it("stays there when its second word is a new one", () => {
    const text = ALICE.replace("CHAPTER I.", "CHAPTER CHAPTER");
    expect(findPlace(text, beginning)).toEqual({ offset: 0, words: "changed" });
  });

  it("finds the changed first words of a chapter behind a new foreword", () => {
    const foreword = `${"A foreword. ".repeat(20)}\n`;
    const text = foreword + ALICE.replace("Down the", "Into the");
    expect(findPlace(text, beginning)).toEqual({ offset: foreword.length, words: "changed" });
  });
});
