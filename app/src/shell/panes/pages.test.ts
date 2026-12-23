import type { Hinge, WindowShape } from "@app/platform/window";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { divideIntoPages, type PageSpan } from "./pages.ts";

/** Writes the pages of a window as `start+width`, from left to right. */
function pagesOf(width: number, height: number, hinge?: Hinge): string {
  return divideIntoPages({ width, height, hinge, posture: "flat" })
    .map((page) => `${String(page.start)}+${String(page.width)}`)
    .join(" ");
}

const down = (start: number, size: number): Hinge => ({ runs: "down", start, size });

describe("divideIntoPages without a hinge", () => {
  it.each([
    ["a phone", 390, 844, "0+390"],
    ["one pixel too narrow for two", 639, 900, "0+639"],
    ["the smallest window with two", 640, 560, "0+320 320+320"],
    ["one pixel too low for two", 640, 559, "0+640"],
    ["a tablet", 820, 1180, "0+410 410+410"],
    ["the widest window without an empty edge", 1600, 900, "0+800 800+800"],
    ["a large monitor", 2000, 1000, "200+800 1000+800"],
    ["a wide and low window: one page in the middle", 1000, 400, "100+800"],
    ["a window that is hidden", 0, 0, "0+0"],
  ])("%s", (_, width, height, pages) => {
    expect(pagesOf(width, height)).toBe(pages);
  });
});

describe("divideIntoPages with a hinge", () => {
  it.each([
    ["between two halves", 841, 673, down(410, 20), "0+410 430+411"],
    ["wins over a window that is too low", 841, 400, down(410, 20), "0+410 430+411"],
    [
      "a crease in the middle divides like no hinge at all",
      2000,
      1000,
      down(1000, 0),
      "200+800 1000+800",
    ],
    ["both pages stand close to it", 2040, 1000, down(1000, 40), "200+800 1040+800"],
    ["too far left for a page: one page beside it", 700, 800, down(200, 20), "220+480"],
    ["too far right for a page", 700, 800, down(480, 20), "0+480"],
    ["beside a side wider than a page", 1300, 800, down(1200, 20), "200+800"],
    ["at the very edge", 390, 844, down(0, 0), "0+390"],
    [
      "across the window changes nothing",
      673,
      841,
      { runs: "across", start: 410, size: 20 },
      "0+336.5 336.5+336.5",
    ],
    ["across a phone changes nothing", 412, 915, { runs: "across", start: 457, size: 0 }, "0+412"],
  ] as const)("%s", (_, width, height, hinge, pages) => {
    expect(pagesOf(width, height, hinge)).toBe(pages);
  });
});

/** Any window, with any hinge that lies inside it. */
const anyWindow: fc.Arbitrary<WindowShape> = fc
  .record({ width: fc.nat(4000), height: fc.nat(4000) })
  .chain(({ width, height }) => {
    const hingeAlong = (runs: Hinge["runs"], length: number): fc.Arbitrary<Hinge> =>
      fc.tuple(fc.nat(length), fc.nat(length)).map(([one, other]) => ({
        runs,
        start: Math.min(one, other),
        size: Math.abs(one - other),
      }));
    return fc.record({
      width: fc.constant(width),
      height: fc.constant(height),
      hinge: fc.option(fc.oneof(hingeAlong("down", width), hingeAlong("across", height)), {
        nil: undefined,
      }),
      posture: fc.constantFrom("flat", "halfOpen"),
    });
  });

/** Says whether a page lies on a part of the window. Of a crease, which has no width, that means: on both sides of it. */
const overlaps = ({ start, width }: PageSpan, from: number, to: number): boolean =>
  start < to && start + width > from;

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
describe("in any window, with a hinge anywhere in it", () => {
  const holds = (check: (shape: WindowShape, pages: readonly PageSpan[]) => void) =>
    fc.assert(
      fc.property(anyWindow, (shape) => {
        check(shape, divideIntoPages(shape));
      }),
      { numRuns: 1000 },
    );

  it("a page stays inside the window and is at most 800 wide", () =>
    holds(({ width }, pages) => {
      for (const page of pages) {
        expect(page.start).toBeGreaterThanOrEqual(0);
        expect(page.start + page.width).toBeLessThanOrEqual(width);
        expect(page.width).toBeLessThanOrEqual(800);
      }
    }));

  it("two pages never overlap, stand from left to right, and are at least 320 wide", () =>
    holds((_, [first, second]) => {
      if (first === undefined || second === undefined) return;
      expect(second.start).toBeGreaterThanOrEqual(first.start + first.width);
      expect(Math.min(first.width, second.width)).toBeGreaterThanOrEqual(320);
    }));

  it("no page lies on a hinge that runs down", () =>
    holds(({ hinge }, pages) => {
      if (hinge?.runs !== "down") return;
      const onHinge = pages.filter((page) => overlaps(page, hinge.start, hinge.start + hinge.size));
      expect(onHinge).toEqual([]);
    }));
});
