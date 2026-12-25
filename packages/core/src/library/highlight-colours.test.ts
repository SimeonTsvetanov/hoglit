// Whatever page a reader chooses, highlighted letters can be read, and a highlight can be seen.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { colourOf, contrastOf, LEAST_CONTRAST, type Rgb, writeHex } from "./colours.ts";
import { HIGHLIGHT_COLOURS, highlightOn } from "./highlight-colours.ts";

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

describe("highlightOn", () => {
  it.each(HIGHLIGHT_COLOURS)("gives %s a ground of its own on white and on black paper", (code) => {
    const pages = [
      { ink: BLACK, paper: WHITE },
      { ink: WHITE, paper: BLACK },
    ];
    const grounds = pages.map((page) => writeHex(highlightOn(code, page)));
    expect(new Set([...grounds, "#ffffff", "#000000"]).size).toBe(4);
  });

  it("tells all colours apart on one page", () => {
    const on = { ink: BLACK, paper: WHITE };
    const grounds = HIGHLIGHT_COLOURS.map((code) => writeHex(highlightOn(code, on)));
    expect(new Set(grounds).size).toBe(HIGHLIGHT_COLOURS.length);
  });

  it("can be read under every pair that a reader may choose", async () => {
    const tone = fc.record({
      hue: fc.integer({ min: 0, max: 360 }),
      strength: fc.integer({ min: 0, max: 100 }),
      lightness: fc.integer({ min: 0, max: 100 }),
    });
    await fc.assert(
      fc.property(tone, tone, fc.constantFrom(...HIGHLIGHT_COLOURS), (one, other, code) => {
        const [ink, paper] = [colourOf(one), colourOf(other)];
        fc.pre(contrastOf(ink, paper) >= LEAST_CONTRAST);
        expect(contrastOf(ink, highlightOn(code, { ink, paper }))).toBeGreaterThanOrEqual(
          LEAST_CONTRAST,
        );
      }),
    );
  });
});
