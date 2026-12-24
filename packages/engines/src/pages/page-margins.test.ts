import { describe, expect, it } from "vitest";
import { gapFor } from "./page-margins.ts";

/** How wide the text gets, as the copied engine calculates it (`#top` and `#beforeRender` in paginator.js). */
function textWidth(width: number, gap: number): number {
  const share = gap / 100;
  const pages = Math.min(width * (1 - share), 720);
  return pages - (share / (1 - share)) * pages;
}

describe("gapFor", () => {
  it.each([
    [320, 24, 272],
    [390, 44, 302],
    [720, 24, 672],
    [740, 24, 672],
    [800, 44, 632],
    [1_700, 12, 696],
  ])("in %i px leaves margins of %i px and %i px for the text", (width, margins, text) => {
    expect(textWidth(width, gapFor(width, margins))).toBeCloseTo(text, 5);
  });
});
