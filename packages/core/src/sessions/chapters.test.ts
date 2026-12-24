// Where a chapter ends, as tables. The outline of the tests names two: the first begins after 100 characters and runs over two
// files, the second is the third file.
import type { Outline } from "@app/core/contracts";
import { endsChapter, hasChapters } from "@app/core/sessions";
import { describe, expect, it } from "vitest";
import { OUTLINE, placeAt } from "./test/made-up-sessions.ts";

/** Names the places at which chapters begin, in the first file. */
const withContents = (...places: readonly number[]): Outline => ({
  ...OUTLINE,
  contents: places.map((charactersBefore) => ({
    title: "x",
    depth: 0,
    chapter: 0,
    charactersBefore,
  })),
});

describe("a chapter ends", () => {
  it.each([
    ["when the next page begins with the next entry", placeAt(1, 900), placeAt(2, 0), true],
    ["when the next entry begins in the middle of the page", placeAt(1, 900), placeAt(2, 50), true],
    ["not at the end of its first file", placeAt(0, 900), placeAt(1, 0), false],
    ["not in its middle", placeAt(1, 0), placeAt(1, 500), false],
    ["not before the first entry: a cover is no chapter", placeAt(0, 0), placeAt(0, 500), false],
    ["not in the last one, which ends with the book", placeAt(2, 0), placeAt(2, 50_000), false],
    ["not on the way back", placeAt(2, 0), placeAt(1, 900), false],
    ["when it is one page long", placeAt(0, 100), placeAt(2, 0), true],
    ["not in a file that the outline does not have", placeAt(1, 900), placeAt(7, 0), false],
  ])("%s", (_when, from, to, expected) => {
    expect(endsChapter(OUTLINE, from, to)).toBe(expected);
  });

  it("at an entry of any depth, and in contents that are out of order", () => {
    const outline = withContents(400, 0);
    const [first, second] = outline.contents;
    if (first === undefined || second === undefined) throw new Error("There are two entries.");
    const nested = { ...outline, contents: [{ ...first, depth: 3 }, second] };
    expect(endsChapter(nested, placeAt(0, 300), placeAt(0, 400))).toBe(true);
  });
});

describe("a book has chapters", () => {
  it.each([
    ["with two entries", withContents(0, 400), true],
    ["with entries that are out of order", withContents(400, 0), true],
    ["not without contents", withContents(), false],
    ["not with one entry", withContents(0), false],
    [
      "not with two entries at one place, such as a part and its chapter",
      withContents(0, 0),
      false,
    ],
  ])("%s", (_when, outline, expected) => {
    expect(hasChapters(outline)).toBe(expected);
  });
});
