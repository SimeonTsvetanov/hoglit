import * as fc from "fast-check";
import { expect, it } from "vitest";
import { findSpread, laySpreads } from "./spreads.ts";

it("lays one page after another", () => {
  expect(laySpreads(3, 1)).toEqual([[0], [1], [2]]);
});

it.each([
  [1, [[0]]],
  [2, [[0], [1]]],
  [5, [[0], [1, 2], [3, 4]]],
  [6, [[0], [1, 2], [3, 4], [5]]],
])("lays %i pages in pairs behind the cover", (pageCount, spreads) => {
  expect(laySpreads(pageCount, 2)).toEqual(spreads);
});

it("holds each page once, and finds it", async () => {
  await fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 60 }),
      fc.constantFrom(1 as const, 2 as const),
      (pageCount, columns) => {
        const spreads = laySpreads(pageCount, columns);
        expect(spreads.flat()).toEqual(Array.from({ length: pageCount }, (_, page) => page));
        for (let page = 0; page < pageCount; page += 1) {
          expect(spreads[findSpread(spreads, page)]).toContain(page);
        }
      },
    ),
  );
});

it("takes a page behind the end for the last", () => {
  expect(findSpread(laySpreads(4, 2), 9)).toBe(2);
});
