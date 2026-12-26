import { expect, it } from "vitest";
import { hasFixedPages } from "./fixed-formats.ts";

it.each([
  ["comic", true],
  ["epub", false],
  ["m4b", false],
])("says whether the pages of a book of the kind %s are pictures: %s", (format, isFixed) => {
  expect(hasFixedPages({ format })).toBe(isFixed);
});
