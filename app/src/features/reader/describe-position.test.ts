// The numbers of the quiet line. The made-up book has ten pages of 200 words, in three chapters of 3, 3 and 4 pages.
import { expect, it } from "vitest";
import { describePosition } from "./describe-position.ts";
import { entriesAt, OUTLINE, pageStart } from "./test/made-up-reader.ts";

const onPage = (page: number, isEnd = false) => ({ place: pageStart(page), isEnd });

it.each([
  ["at the beginning", onPage(0), { minutesLeft: 3, percent: 0, chapterTitle: "From 0" }],
  ["on the last page of a chapter", onPage(5), { minutesLeft: 1, percent: 50 }],
  ["at the end of the book", onPage(9, true), { minutesLeft: 1, percent: 100 }],
])("counts to the end of the chapter %s", (_where, page, expected) => {
  expect(describePosition(OUTLINE, page, 200)).toMatchObject({ ...expected, nextEnd: "chapter" });
});

it("follows the speed of the reader", () => {
  expect(describePosition(OUTLINE, onPage(0), 100).minutesLeft).toBe(6);
});

it("counts to the end of a book without chapters", () => {
  const whole = { ...OUTLINE, contents: entriesAt(0) };
  expect(describePosition(whole, onPage(5), 200)).toEqual({
    minutesLeft: 5,
    nextEnd: "book",
    percent: 50,
    chapterTitle: undefined,
  });
});

it.each([
  ["of a book with chapters", entriesAt(300, 600)],
  ["of a book that names itself as its only chapter", entriesAt(300)],
])("counts to the end of the book on the cover %s", (_which, contents) => {
  expect(describePosition({ ...OUTLINE, contents }, onPage(0), 200)).toMatchObject({
    minutesLeft: 10,
    nextEnd: "book",
  });
});

it("says no minutes where no word is left", () => {
  expect(describePosition(OUTLINE, onPage(10, true), 200).minutesLeft).toBeUndefined();
});

it("says nothing of a book that nobody has counted", () => {
  expect(describePosition(undefined, onPage(5), 200)).toMatchObject({
    minutesLeft: undefined,
    percent: undefined,
  });
});

it("says the page of a comic, and no minutes", () => {
  const comic = { ...OUTLINE, chapters: Array(4).fill({ characters: 0, words: 0 }), contents: [] };
  const shown = { ...onPage(0), page: { number: 1, last: 2, count: 4 } };
  expect(describePosition(comic, shown, 200)).toMatchObject({
    page: { number: 1, last: 2, count: 4 },
    percent: 0,
    minutesLeft: undefined,
  });
});
