import { expect, it } from "vitest";
import { fillText } from "./fill-text.ts";

it("puts each value into its place, and reads no place out of a file name", () => {
  const values = { number: "3", count: "20", name: "{number} $& walden.epub" };
  expect(fillText("{number} of {count}: {name}", values)).toBe("3 of 20: {number} $& walden.epub");
});

it("leaves a place that nobody fills, so that a wrong text is seen", () => {
  expect(fillText("{nubmer} of {count}", { number: "3", count: "20" })).toBe("{nubmer} of 20");
});
