// What the hedgehog can wear, and which book brings it.
import { describe, expect, it } from "vitest";
import { CLOTHES, clothesOf, isClothesCode, WEAR_PLACES } from "./clothes.ts";
import released from "./released-clothes.json" with { type: "json" };

describe("the clothes", () => {
  it("keep the released codes, places and order: another one would take away what readers wear", () => {
    expect(CLOTHES.slice(0, released.length)).toEqual(released);
  });

  it("have a code each, and there is something for every place among the first three", () => {
    expect(new Set(CLOTHES.map(({ code }) => code)).size).toBe(CLOTHES.length);
    expect(new Set(CLOTHES.slice(0, 3).map(({ on }) => on))).toEqual(new Set(WEAR_PLACES));
  });

  it("come one with every finished book, until there are no more", () => {
    expect(clothesOf(0)).toEqual([]);
    expect(clothesOf(2)).toEqual(["scarf", "sunglasses"]);
    expect(clothesOf(1000)).toHaveLength(CLOTHES.length);
  });

  it("are told from what a newer version may have written", () => {
    expect(isClothesCode("beret")).toBe(true);
    expect(isClothesCode("space-helmet")).toBe(false);
  });
});
