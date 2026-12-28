// The gifts of the levels: one each, for ever the same.
import { describe, expect, it } from "vitest";
import { AGES } from "./ages.ts";
import { GIFTS, giftOfLevel, giftsUpTo, holdingOf, isGiftCode, levelOfGift } from "./gifts.ts";
import { LAST_LEVEL, levelOf } from "./levels.ts";
import released from "./released-gifts.json" with { type: "json" };

const codes = GIFTS.map(({ code }) => code);

describe("the gifts of the levels", () => {
  it("are each given once", () => {
    expect(new Set(codes).size).toBe(codes.length);
    expect(giftOfLevel(1)).toBeUndefined();
    expect(giftOfLevel(2)).toBe("boat-picture");
  });

  it("keep the codes and the levels with which readers have got them", () => {
    expect(codes.slice(0, released.length)).toEqual(released);
  });

  it("last longer than a year for who makes a step on every day", () => {
    const afterOneYear = levelOf({ tenths: 366 * 300, days: 366 });
    expect(giftOfLevel(afterOneYear)).toBeDefined();
  });

  it("come to a reader in the order of the levels", () => {
    expect(giftsUpTo(1)).toEqual([]);
    expect(giftsUpTo(4)).toEqual(["boat-picture", "mug", "tulip"]);
    expect(giftsUpTo(100)).toEqual(codes);
  });

  it("go on to the last level, one for each", () => {
    expect(codes).toHaveLength(LAST_LEVEL - 1);
    expect(giftOfLevel(LAST_LEVEL)).toBe("golden-hedgehog");
  });

  it("know their level", () => {
    for (const code of codes) expect(giftOfLevel(levelOfGift(code))).toBe(code);
  });

  it("are a portrait of the age that ends, as long as the list goes", () => {
    const portraits = AGES.slice(1, 4).map(({ fromLevel }) => giftOfLevel(fromLevel));
    expect(portraits).toEqual(["portrait-baby", "portrait-young", "portrait-explorer"]);
  });

  it("stand, hang or go along the ceiling", () => {
    expect(["mug", "kite", "lights"].map((code) => isGiftCode(code) && holdingOf(code))).toEqual([
      "stands",
      "hangs",
      "garland",
    ]);
  });

  it("are told from what a newer version has given", () => {
    expect(isGiftCode("mug")).toBe(true);
    expect(isGiftCode("time-machine")).toBe(false);
  });
});
