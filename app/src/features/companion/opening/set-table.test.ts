import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { setTable } from "./set-table.ts";

const rooms = fc.record({
  width: fc.integer({ min: 320, max: 3000 }),
  height: fc.integer({ min: 320, max: 2000 }),
});

describe("the place where a book is opened", () => {
  it("holds the whole book and the middle of the hedgehog in every window", async () => {
    await fc.assert(
      fc.property(rooms, (room) => {
        const { book, figure } = setTable(room);
        expect(book.left).toBeGreaterThan(0);
        expect(book.top).toBeGreaterThan(0);
        expect(book.top + book.height).toBeLessThan(room.height);
        expect(figure.left + figure.width / 2).toBeLessThan(room.width);
        expect(figure.top + figure.height * 0.9).toBeLessThan(room.height);
      }),
    );
  });

  it("has the shape of a cover, and is no larger than a book on a monitor", () => {
    const { book } = setTable({ width: 2560, height: 1440 });
    expect(book.width / book.height).toBeCloseTo(2 / 3);
    expect(book.height).toBe(520);
  });
});
