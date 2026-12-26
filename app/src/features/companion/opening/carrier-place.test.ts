import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { carrierAt, strideOut } from "./carrier-place.ts";

const PHONE = { width: 393, height: 851 };
const BOOK = { left: 24, top: 250, width: 100, height: 150 };

describe("carrierAt", () => {
  test("stands under the middle of the book", () => {
    const { left, top, width } = carrierAt(BOOK, PHONE);
    expect(left + width / 2).toBeCloseTo(74);
    expect(top).toBeLessThan(400);
    expect(top).toBeGreaterThan(370);
  });

  test("stays inside the window, wherever the book is", async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: 0, max: 293, noNaN: true }),
        fc.double({ min: 0, max: 850, noNaN: true }),
        (left, top) => {
          const place = carrierAt({ ...BOOK, left, top }, PHONE);
          expect(place.left).toBeGreaterThanOrEqual(0);
          expect(place.left + place.width).toBeLessThanOrEqual(PHONE.width);
          expect(place.top + place.height).toBeLessThanOrEqual(PHONE.height);
        },
      ),
    );
  });
});

describe("strideOut", () => {
  test("leaves on the nearer side, and nothing of the book stays in sight", () => {
    const left = strideOut(BOOK, carrierAt(BOOK, PHONE), PHONE.width);
    expect(74 + left.far + BOOK.width / 2).toBeLessThan(0);
    const other = { ...BOOK, left: 270 };
    const right = strideOut(other, carrierAt(other, PHONE), PHONE.width);
    expect(320 + right.far - BOOK.width / 2).toBeGreaterThan(PHONE.width);
  });

  test("hops more often on a wide window, but never for long", () => {
    const wide = { width: 2560, height: 1440 };
    const book = { ...BOOK, left: 1230 };
    expect(strideOut(book, carrierAt(book, wide), wide.width).hops).toBe(5);
    expect(strideOut(BOOK, carrierAt(BOOK, PHONE), PHONE.width).hops).toBe(2);
  });
});
