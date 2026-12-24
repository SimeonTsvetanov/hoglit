import { describe, expect, it } from "vitest";
import { fitLetters } from "./fit-letters.ts";

describe("fitLetters", () => {
  it.each([
    ["p { font-size: 12pt; }", "p { font-size: 1rem; }"],
    ["p { font-size: 20px !important; }", "p { font-size: 1.25rem !important; }"],
    ["font-size: small;", "font-size: 0.8125rem;"],
    ["font-size: 0.9em;", "font-size: 0.9em;"],
    ["font-size: larger;", "font-size: larger;"],
    ["p { line-height: 1.2; }", "p { line-height: calc(1.2 * var(--line-share)); }"],
    ["line-height: 24px;", "line-height: calc(1.5rem * var(--line-share));"],
    ["line-height: 120%;", "line-height: calc(120% * var(--line-share));"],
    ["line-height: normal;", "line-height: var(--line-spacing);"],
    ["line-height: inherit;", "line-height: inherit;"],
    [
      "font: italic 12px / 1.2 Georgia;",
      "font: italic 0.75rem / calc(1.2 * var(--line-share)) Georgia;",
    ],
    ["font: 12px serif;", "font: 0.75rem serif;"],
    ["p { width: 12px; }", "p { width: 12px; }"],
  ])("lets %s follow the reader", (style, fitted) => {
    expect(fitLetters(style)).toBe(fitted);
  });
});
