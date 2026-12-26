import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  fitInto,
  type Frame,
  isWiderThanWindow,
  keepInside,
  restingView,
  stepOnPage,
  zoomAt,
  zoomByTaps,
} from "./zoom.ts";

/** A phone, and a page that is seen whole in it with room above and below. */
const FRAME: Frame = { window: { width: 400, height: 800 }, pages: { width: 400, height: 600 } };
/** A wide window, in which a page has room on both sides. */
const WIDE: Frame = { window: { width: 800, height: 600 }, pages: { width: 400, height: 600 } };
const WHOLE = { scale: 1, x: 0, y: 0 };

const views = fc.record({
  scale: fc.double({ min: 0.1, max: 20, noNaN: true }),
  x: fc.double({ min: -9_000, max: 9_000, noNaN: true }),
  y: fc.double({ min: -9_000, max: 9_000, noNaN: true }),
});

describe("the edges", () => {
  it("never let a page leave the window, whatever the fingers do", async () => {
    await fc.assert(
      fc.property(fc.constantFrom(FRAME, WIDE), views, (frame, view) => {
        const { scale, x, y } = keepInside(frame, view);
        expect(scale).toBeGreaterThanOrEqual(1);
        // On each side is either no empty room, or as much as on the other.
        const spareAcross = Math.max(0, frame.pages.width * scale - frame.window.width) / 2;
        const spareDown = Math.max(0, frame.pages.height * scale - frame.window.height) / 2;
        expect(Math.abs(x)).toBeLessThanOrEqual(spareAcross);
        expect(Math.abs(y)).toBeLessThanOrEqual(spareDown);
      }),
    );
  });

  it("change nothing on a view that is inside", async () => {
    await fc.assert(
      fc.property(views, (view) => {
        const once = keepInside(WIDE, view);
        expect(keepInside(WIDE, once)).toEqual(once);
      }),
    );
  });
});

describe("where a page begins", () => {
  it("is the whole of it", () => {
    expect(restingView(WIDE, undefined, "top")).toEqual(WHOLE);
    expect(restingView(WIDE, "page", "end")).toEqual(WHOLE);
  });

  it("is its top when it is as wide as the window, or its end for who comes back", () => {
    expect(restingView(WIDE, "width", "top")).toEqual({ scale: 2, x: 0, y: 300 });
    expect(restingView(WIDE, "width", "end")).toEqual({ scale: 2, x: 0, y: -300 });
    expect(restingView(FRAME, "width", "top")).toEqual(WHOLE);
  });
});

describe("a larger page", () => {
  it("keeps the point under the fingers", () => {
    const at = { x: 60, y: -40 };
    const view = zoomAt(WIDE, { scale: 3, x: 0, y: 0 }, 1.5, at);
    // The point was 20 to the right of the middle of the page, and 13.3 above it.
    expect(view.scale).toBe(4.5);
    expect(view.x + 20 * 4.5).toBeCloseTo(at.x);
    expect(view.y - (40 / 3) * 4.5).toBeCloseTo(at.y);
  });

  it("comes with two taps, and goes with two more", () => {
    const larger = zoomByTaps(FRAME, WHOLE, WHOLE, { x: 0, y: 0 });
    expect(larger.scale).toBe(2.5);
    expect(zoomByTaps(FRAME, larger, WHOLE, { x: 0, y: 0 })).toEqual(WHOLE);
  });

  it("is wider than the window only when a part of it cannot be seen", () => {
    expect(isWiderThanWindow(FRAME, WHOLE)).toBe(false);
    expect(isWiderThanWindow(FRAME, { ...WHOLE, scale: 1.1 })).toBe(true);
    expect(isWiderThanWindow(WIDE, { ...WHOLE, scale: 2 })).toBe(false);
  });
});

it("a step goes down as far as there is more, and then no further", () => {
  let view = restingView(WIDE, "width", "top");
  const seen = [view.y];
  for (let steps = 0; steps < 9; steps += 1) {
    const next = stepOnPage(WIDE, view, "forward");
    if (next === undefined) break;
    view = next;
    seen.push(view.y);
  }
  expect(seen).toEqual([300, -228, -300]);
  expect(stepOnPage(WIDE, view, "back")?.y).toBe(228);
  expect(stepOnPage(FRAME, WHOLE, "forward")).toBeUndefined();
});

it("a picture fits into its room in both directions", () => {
  expect(fitInto({ width: 100, height: 100 }, { width: 50, height: 25 })).toEqual({
    width: 100,
    height: 50,
  });
  expect(fitInto({ width: 100, height: 100 }, { width: 0, height: 0 })).toEqual({
    width: 100,
    height: 100,
  });
});
