import { describe, expect, it } from "vitest";
import {
  colourOf,
  contrastOf,
  LEAST_CONTRAST,
  makeReadable,
  readHex,
  type Tone,
  toneOf,
  writeHex,
} from "./colours.ts";
import { nearestReadable } from "./page-tones.ts";

const tone = (hue: number, strength: number, lightness: number): Tone => ({
  hue,
  strength,
  lightness,
});

it("contrastOf gives the numbers of WCAG", () => {
  expect(contrastOf([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
  expect(contrastOf([255, 255, 255], [118, 118, 118])).toBeCloseTo(4.54, 2);
});

describe("a tone", () => {
  it.each([
    ["#ff0000", tone(0, 100, 50)],
    ["#00ff00", tone(120, 100, 50)],
    ["#0000ff", tone(240, 100, 50)],
    ["#ff00ff", tone(300, 100, 50)],
    ["#ffffff", tone(0, 0, 100)],
    ["#000000", tone(0, 0, 0)],
  ])("of %s and back", (hex, its) => {
    expect(toneOf(readHex(hex))).toEqual(its);
    expect(writeHex(colourOf(its))).toBe(hex);
  });

  it("comes back nearly the same for any colour", () => {
    const paper = readHex("#f1dfc0");
    for (const [at, part] of colourOf(toneOf(paper)).entries()) {
      expect(Math.abs(part - (paper[at] ?? 0))).toBeLessThanOrEqual(3);
    }
  });
});

describe("the nearest readable colours", () => {
  it("exist for every pair, and leave one that can be read as it is", () => {
    for (let hue = 0; hue < 360; hue += 60) {
      for (let lightness = 0; lightness <= 100; lightness += 10) {
        const paper = tone(hue, 60, lightness);
        const text = tone(360 - hue, 80, 50);
        const now = nearestReadable({ text, paper });
        expect(contrastOf(colourOf(now.text), colourOf(now.paper))).toBeGreaterThanOrEqual(
          LEAST_CONTRAST,
        );
        expect(nearestReadable(now)).toEqual(now);
      }
    }
  });

  it("keep the hue and take the shorter way", () => {
    // White on a light grey: the grey has a shorter way down than the white to black.
    const now = nearestReadable({ text: tone(0, 0, 100), paper: tone(30, 50, 60) });
    expect(now.text).toEqual(tone(0, 0, 100));
    expect(now.paper).toMatchObject({ hue: 30, strength: 50 });
    expect(makeReadable(tone(0, 0, 60), [255, 255, 255]).lightness).toBeLessThan(47);
  });
});
