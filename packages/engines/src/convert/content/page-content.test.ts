// How the pages of a PDF become a text that flows.
import { expect, it } from "vitest";
import { dropRunningLines, joinPages, natureOf } from "./page-content.ts";

it("takes away the number of the page and the title that runs along", () => {
  const pages = Array.from({ length: 8 }, (_, page) => [
    "The Sea",
    `A line of its own on page ${"abcdefgh".charAt(page)}`,
    String(page + 1),
  ]);
  const left = dropRunningLines(pages);
  expect(left.flat().filter((line) => line === "The Sea" || /^\d+$/.test(line))).toEqual([]);
  expect(left.flat()).toHaveLength(8);
});

it("joins a sentence and a word that the end of a page has cut", () => {
  expect(joinPages([["The ship went on and"], ["on. Then it stopped."]])).toEqual([
    "The ship went on and on. Then it stopped.",
  ]);
  expect(joinPages([["He saw the light-"], ["house at last."]])).toEqual([
    "He saw the lighthouse at last.",
  ]);
});

it("takes a scan for a book of pictures", () => {
  const draw = (): Promise<never> => Promise.reject(new Error("Nobody asks for a page here."));
  const book = { fixedPages: { direction: "ltr", draw }, chapterCount: 2 } as const;
  expect(
    natureOf(book, {
      chapters: [
        { characters: 3, words: 1 },
        { characters: 0, words: 0 },
      ],
    }),
  ).toBe("pictures");
  expect(
    natureOf(book, {
      chapters: [
        { characters: 900, words: 150 },
        { characters: 800, words: 130 },
      ],
    }),
  ).toBe("text");
});
