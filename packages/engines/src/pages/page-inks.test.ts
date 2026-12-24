import { describe, expect, it } from "vitest";
import { contrastOf, listInks, nameInks, readRgb } from "./page-inks.ts";

describe("nameInks", () => {
  it.each([
    ["p { color: red; }", "p { color: var(--ink-red, red); }"],
    ["color: red !important;", "color: var(--ink-red, red) !important;"],
    [
      "p { margin: 0px; color: rgb(1, 2, 3); }",
      "p { margin: 0px; color: var(--ink-rgb_40_1_44__32_2_44__32_3_41_, rgb(1, 2, 3)); }",
    ],
    ["p { color: initial; }", "p { color: inherit; }"],
    ["p { color: currentcolor; }", "p { color: currentcolor; }"],
    ["p { border-color: red; }", "p { border-color: red; }"],
    ["@media (color: 8) { p { margin: 0px; } }", "@media (color: 8) { p { margin: 0px; } }"],
  ])("turns %s into a style that can change", (style, named) => {
    expect(nameInks(style)).toBe(named);
  });
});

it("listInks finds each ink once, also one with commas and brackets", () => {
  const styles = ["p { color: red; } b { color: rgb(1, 2, 3); }", "color: red;"].map(nameInks);
  expect(listInks(styles)).toEqual(["red", "rgb(1, 2, 3)"]);
});

it("contrastOf gives the numbers of WCAG", () => {
  expect(contrastOf([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
  expect(contrastOf([255, 255, 255], [118, 118, 118])).toBeCloseTo(4.54, 2);
});

it("readRgb leaves a colour that is seen through to nobody's guess", () => {
  expect(readRgb("rgb(1, 2, 3)")).toEqual([1, 2, 3]);
  expect(readRgb("rgba(1, 2, 3, 0.5)")).toBeUndefined();
});
