// The entries of the contents, in the outline of the tests: 100 characters for every 20 words.
import type { ContentsEntry, Outline } from "@app/core/contracts";
import { findEntryAt, measureEntries } from "@app/core/sessions";
import { expect, it } from "vitest";
import { OUTLINE, placeAt } from "./test/made-up-sessions.ts";

const entry = (depth: number, chapter: number, charactersBefore: number): ContentsEntry => ({
  title: "x",
  depth,
  chapter,
  charactersBefore,
});

/** A part with two chapters in it, the first of which begins with the part, and a part without any. */
const NESTED: Outline = {
  ...OUTLINE,
  contents: [entry(0, 0, 100), entry(1, 0, 100), entry(1, 1, 0), entry(0, 2, 0)],
};

it.each([
  ["before the first entry", placeAt(0, 99), undefined],
  ["at a letter where two begin: the deeper one", placeAt(0, 100), 1],
  ["in the middle of an entry", placeAt(1, 700), 2],
  ["in the last one", placeAt(2, 49_000), 3],
  ["in a file that the outline does not have", placeAt(7, 0), undefined],
])("finds the entry of a place %s", (_where, place, expected) => {
  expect(findEntryAt(NESTED, place)).toBe(expected);
});

it("counts the words of an entry with those nested inside it, and the last one to the end of the book", () => {
  expect(measureEntries(NESTED)).toEqual([380, 180, 200, 10_000]);
  expect(measureEntries({ ...OUTLINE, contents: [] })).toEqual([]);
});
