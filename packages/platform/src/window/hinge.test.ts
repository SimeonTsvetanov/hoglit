// What no test browser can show: Chromium's device emulation knows one hinge and no more.
import { describe, expect, it } from "vitest";
import { readHinge } from "./hinge.ts";

/** Builds a segment from its place and size, as a browser would. */
const segment = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe("readHinge", () => {
  it.each([
    ["no segment", []],
    ["one segment", [segment(0, 0, 390, 844)]],
  ])("finds none in %s", (_, segments) => {
    expect(readHinge(segments)).toBeUndefined();
  });

  it.each([
    [
      "that runs down",
      [segment(0, 0, 410, 673), segment(430, 0, 411, 673)],
      { runs: "down", start: 410, size: 20 },
    ],
    [
      "that runs across",
      [segment(0, 0, 673, 410), segment(0, 430, 673, 411)],
      { runs: "across", start: 410, size: 20 },
    ],
    [
      "without a width, running down",
      [segment(0, 0, 420, 673), segment(420, 0, 421, 673)],
      { runs: "down", start: 420, size: 0 },
    ],
    [
      "without a width, running across",
      [segment(0, 0, 673, 420), segment(0, 420, 673, 421)],
      { runs: "across", start: 420, size: 0 },
    ],
    [
      "of a device that folds twice: the first",
      [segment(0, 0, 330, 700), segment(340, 0, 330, 700), segment(680, 0, 330, 700)],
      { runs: "down", start: 330, size: 10 },
    ],
  ] as const)("finds the one %s", (_, segments, hinge) => {
    expect(readHinge(segments)).toEqual(hinge);
  });
});
