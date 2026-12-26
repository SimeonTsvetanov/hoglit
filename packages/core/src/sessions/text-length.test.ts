import type { Outline } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { measureLeft } from "./time-left.ts";
import { placeAt } from "./test/made-up-sessions.ts";
import { lengthsOf, measureBook } from "./text-length.ts";

/** A comic of four pages: each is a chapter, and nobody can count a letter in it. */
const COMIC: Outline = {
  countingRule: 1,
  chapters: Array(4).fill({ characters: 0, words: 0 }),
  contents: [],
};

describe("a book without a letter", () => {
  it("is as long as it has pages, and takes no time that anybody knows", () => {
    expect(measureBook(COMIC)).toEqual({ characters: 4, words: 0 });
  });

  it("has fewer of them left with each page", () => {
    const left = [0, 1, 2, 3].map((page) => measureLeft(COMIC, placeAt(page, 0))?.book.characters);
    expect(left).toEqual([4, 3, 2, 1]);
  });
});

it("a chapter that is only a picture has no length in a book with letters", () => {
  const chapters = [
    { characters: 0, words: 0 },
    { characters: 9, words: 2 },
  ];
  expect(lengthsOf({ ...COMIC, chapters })).toBe(chapters);
});
