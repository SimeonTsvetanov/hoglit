import { expect, it } from "vitest";
import { type NestedEntry, nestEntries } from "./nest-entries.ts";

/** Writes a tree in short: the index of an entry, and those inside it in brackets. */
const inShort = (entries: readonly NestedEntry[]): string =>
  entries
    .map(
      ({ index, children }) =>
        `${String(index)}${children.length > 0 ? `(${inShort(children)})` : ""}`,
    )
    .join(" ");

it.each([
  ["a flat list", [0, 0, 0], "0 1 2"],
  ["parts with chapters", [0, 1, 1, 0, 1], "0(1 2) 3(4)"],
  ["a depth that is left out", [0, 2, 1, 2], "0(1 2(3))"],
  ["a list that begins deep", [2, 0, 1], "0 1(2)"],
  ["nothing", [], ""],
])("nests %s", (_what, depths, expected) => {
  const contents = depths.map((depth) => ({ title: "x", depth, chapter: 0, charactersBefore: 0 }));
  expect(inShort(nestEntries(contents))).toBe(expected);
});
