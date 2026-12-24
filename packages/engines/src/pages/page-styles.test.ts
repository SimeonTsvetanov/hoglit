import { describe, expect, it } from "vitest";
import { fitStyle } from "./page-styles.ts";

describe("fitStyle", () => {
  it.each([
    ["p { width: 50vw; }", "p { width: calc(50 * var(--page-width) / 100); }"],
    ["p { width: .5dvw; }", "p { width: calc(.5 * var(--page-width) / 100); }"],
    [
      "p { width: calc(1px + 2.5svw); }",
      "p { width: calc(1px + calc(2.5 * var(--page-width) / 100)); }",
    ],
    [
      ".w { margin-left: -50vw; width: 100vw; }",
      ".w { margin-left: calc(-50 * var(--page-width) / 100); width: calc(100 * var(--page-width) / 100); }",
    ],
    ["p { width: 50vi; }", "p { width: calc(50 * var(--page-width) / 100); }"],
    ["p { width: 5vmin; }", "p { width: calc(5 * min(var(--page-width), 100vh) / 100); }"],
    ["p { width: 5vmax; }", "p { width: calc(5 * max(var(--page-width), 100vh) / 100); }"],
    ["p { max-width: 120px; color: red; }", "p { max-width: min(120px, 100%); color: red; }"],
    ["max-width: 5em !important;", "max-width: min(5em, 100%) !important;"],
    ["max-inline-size: calc(1em + 2px);", "max-inline-size: min(calc(1em + 2px), 100%);"],
    ["p { color: red; max-width: none; }", "p { color: red; max-width: var(--widest); }"],
    ["max-width: 100% !important;", "max-width: var(--widest) !important;"],
    ["img { max-height: 3em; }", "img { max-height: min(3em, var(--picture-height)); }"],
    ["img { max-height: 100%; }", "img { max-height: var(--picture-height); }"],
    ["max-block-size: none;", "max-block-size: var(--picture-height);"],
    ["p { break-before: page; }", "p { break-before: column; }"],
    ["p { break-inside: avoid-page; }", "p { break-inside: avoid-column; }"],
  ])("fits %s to a page", (style, fitted) => {
    expect(fitStyle(style)).toBe(fitted);
  });

  it.each([
    ".w3vw { color: red; }",
    ".a-5vw { color: red; }",
    "p { height: 5vh; }",
    "@media (max-width: 600px) { p { color: red; } }",
    "@media (max-height: 600px) { p { color: red; } }",
    "page { break-after: avoid; }",
  ])("leaves %s as it is", (style) => {
    expect(fitStyle(style)).toBe(style);
  });
});
