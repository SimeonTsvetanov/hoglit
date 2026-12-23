// The order of places in a book.
import type { Locator } from "@app/core/contracts";
import { comparePlaces, writeLocator } from "@app/core/locator";
import { describe, expect, it } from "vitest";

const TEXT = "Down, down, down. Would the fall never come to an end?";
const at = (chapter: number, offset: number): Locator => writeLocator(TEXT, { chapter, offset });

describe("comparePlaces", () => {
  it("puts places in the order in which they are read", () => {
    const inOrder = [at(0, 5), at(0, 12), at(2, 0), at(2, 40), at(10, 0)];
    const mixed = [3, 0, 4, 2, 1].flatMap((index) => inOrder[index] ?? []);
    expect(mixed.toSorted(comparePlaces)).toEqual(inOrder);
  });

  it("says 0 for the same letter, written twice", () => {
    expect(comparePlaces(at(3, 18), at(3, 18))).toBe(0);
  });
});
