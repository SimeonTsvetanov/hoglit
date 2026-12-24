import { expect, it } from "vitest";
import { fitFamilies } from "./fit-families.ts";

const OURS = "var(--reading-font)";

it.each([
  ["p { font-family: serif; }", `p { font-family: ${OURS}; }`],
  ["p { font-family: Georgia, serif; }", `p { font-family: Georgia, ${OURS}; }`],
  ['font-family: "Minion Pro" !important;', `font-family: "Minion Pro", ${OURS} !important;`],
  ['font-family: "Times New Roman", Times;', `font-family: ${OURS}, ${OURS};`],
  ['font-family: "PT Serif", serif', `font-family: "PT Serif", ${OURS}`],
  ["font-family: initial;", `font-family: ${OURS};`],
  ["p { font: italic 1rem / 1.2 serif; }", `p { font: italic 1rem / 1.2 ${OURS}; }`],
  ["font: 1rem Charis;", `font: 1rem Charis, ${OURS};`],
])("the font of the reader stands in %s", (style, fitted) => {
  expect(fitFamilies(style)).toBe(fitted);
});

it.each([
  "font-family: inherit;",
  "font-family: Arial, sans-serif;",
  "font: 1rem monospace;",
  "font: menu;",
  "font-size: 1rem;",
  ".my-font-family { margin: 0px; }",
])("%s stays as it is", (style) => {
  expect(fitFamilies(style)).toBe(style);
});
