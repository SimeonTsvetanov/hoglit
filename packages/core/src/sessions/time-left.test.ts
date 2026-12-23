// How much is left to read. The outline of the tests has 200, 200 and 10,000 words, and names two chapters: the first
// begins after 20 words and runs over two files, the second is the third file.
import type { Outline } from "@app/core/contracts";
import { measureLeft, secondsToRead } from "@app/core/sessions";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { OUTLINE, placeAt } from "./test/made-up-sessions.ts";

const wordsLeft = (outline: Outline | undefined, place = placeAt(0, 0)) => {
  const left = measureLeft(outline, place);
  return left && [left.chapter.words, left.book.words];
};

describe("what is left to read", () => {
  it.each([
    ["at the beginning, to the first entry of the contents", placeAt(0, 0), 20, 10_400],
    ["at the first entry, over the end of a file", placeAt(0, 100), 380, 10_380],
    ["in the second file of a chapter", placeAt(1, 500), 100, 10_100],
    ["at the end of a chapter", placeAt(1, 1_000), 0, 10_000],
    ["in the last chapter, to the end of the book", placeAt(2, 25_000), 5_000, 5_000],
    ["at the end of the book", placeAt(2, 50_000), 0, 0],
    ["past the end of the book, where a damaged count can lie", placeAt(2, 60_000), 0, 0],
    ["past the end of a file", placeAt(0, 1_500), 200, 10_200],
  ])("is right %s", (_where, place, chapter, book) => {
    expect(wordsLeft(OUTLINE, place)).toEqual([chapter, book]);
  });

  it("is told in characters too", () => {
    expect(measureLeft(OUTLINE, placeAt(1, 400))).toEqual({
      chapter: { characters: 600, words: 120 },
      book: { characters: 50_600, words: 10_120 },
    });
  });

  it("counts to the end of the book when the book has no contents", () => {
    expect(wordsLeft({ ...OUTLINE, contents: [] })).toEqual([10_400, 10_400]);
  });

  it("finds the next chapter in contents that are out of order", () => {
    const contents = OUTLINE.contents.toReversed();
    expect(wordsLeft({ ...OUTLINE, contents })).toEqual([20, 10_400]);
  });

  it.each([
    ["ends at the next entry, however deep it is", 1, 0, [180, 10_380]],
    ["ends with its file when an entry lies past the end of it", 0, 1_500, [180, 10_380]],
    ["ends with the book when an entry names a file that is not there", 9, 500, [10_380, 10_380]],
  ])("in a chapter %s", (_what, chapter, charactersBefore, expected) => {
    const contents = [{ title: "x", depth: 1, chapter, charactersBefore }];
    expect(wordsLeft({ ...OUTLINE, contents }, placeAt(0, 100))).toEqual(expected);
  });

  it("is rounded to the nearest word and character", () => {
    expect(wordsLeft(OUTLINE, placeAt(0, 503))).toEqual([299, 10_299]); // 100.6 words lie before
    const place = { ...placeAt(1, 7), countingRule: 2, progress: 0.500_6 };
    expect(measureLeft(OUTLINE, place)?.chapter.characters).toBe(499); // 500.6 characters lie before
  });

  it("goes by the share of the chapter when another rule has counted the place", () => {
    const place = { ...placeAt(2, 7), countingRule: 2, progress: 0.5 };
    expect(wordsLeft(OUTLINE, place)).toEqual([5_000, 5_000]);
  });

  it("is nothing in a chapter without text, such as a picture at the end", () => {
    const chapters = [...OUTLINE.chapters, { characters: 0, words: 0 }];
    expect(wordsLeft({ ...OUTLINE, chapters }, placeAt(3, 0))).toEqual([0, 0]);
  });

  it("is not known without an outline, or in a chapter that the outline does not have", () => {
    expect(wordsLeft(undefined)).toBeUndefined();
    expect(wordsLeft(OUTLINE, placeAt(3, 0))).toBeUndefined();
  });

  it("never grows on the way forward, and the chapter never has more than the book", async () => {
    const anyPlace = fc
      .tuple(fc.nat(2), fc.nat(1_000))
      .map(([chapter, before]) => placeAt(chapter, before));
    // Also entries that point past the end of their file, or into one that is not there.
    const anyContents = fc.array(
      fc.record({
        title: fc.constant("x"),
        depth: fc.nat(2),
        chapter: fc.nat(4),
        charactersBefore: fc.nat(60_000),
      }),
      { maxLength: 5 },
    );
    await fc.assert(
      fc.property(anyPlace, fc.nat(500), anyContents, (place, further, contents) => {
        const outline = { ...OUTLINE, contents };
        const left = measureLeft(outline, place);
        const later = measureLeft(
          outline,
          placeAt(place.chapter, place.charactersBefore + further),
        );
        if (left === undefined || later === undefined) throw new Error("The outline has both.");
        for (const unit of ["characters", "words"] as const) {
          expect(later.book[unit]).toBeLessThanOrEqual(left.book[unit]);
          expect(left.chapter[unit]).toBeLessThanOrEqual(left.book[unit]);
          expect(left.chapter[unit]).toBeGreaterThanOrEqual(0);
        }
      }),
    );
  });
});

describe("secondsToRead", () => {
  it.each([
    [238, 238, 60],
    [100, 200, 30],
    [1, 238, 0],
    [3, 238, 1],
    [0, 238, 0],
  ])("%i words at %i a minute take %i seconds", (words, wordsPerMinute, seconds) => {
    expect(secondsToRead(words, wordsPerMinute)).toBe(seconds);
  });
});
