// Which cabins are open at a level, and how large the ship is.
import { describe, expect, it } from "vitest";
import { AGES } from "./ages.ts";
import { cabinsUpTo, CABINS, isCabinCode, levelOfCabin, nextCabin, stageOf } from "./cabins.ts";
import { raisedToLevel, levelOf } from "./levels.ts";
import released from "./released-ship.json" with { type: "json" };

describe("the ship", () => {
  it("has the released cabins, and none asks for a higher level than before", () => {
    for (const { code, fromLevel } of released.cabins) {
      expect(isCabinCode(code) && levelOfCabin(code)).toBeLessThanOrEqual(fromLevel);
    }
    expect(CABINS.slice(0, released.cabins.length).map(({ code }) => code)).toEqual(
      released.cabins.map(({ code }) => code),
    );
  });

  it("begins with one cabin and ends with all of them", () => {
    expect(cabinsUpTo(1)).toEqual(["home"]);
    expect(cabinsUpTo(20)).toEqual(["home", "galley", "library"]);
    expect(cabinsUpTo(100)).toHaveLength(CABINS.length);
  });

  it("says which cabin comes next, until there is none", () => {
    expect([1, 9, 10, 91, 92].map(nextCabin)).toEqual([
      "galley",
      "galley",
      "library",
      "lookout",
      undefined,
    ]);
  });

  it("grows from a boat to a great ship, never without a new cabin", () => {
    expect([1, 9, 10, 27, 52, 80, 100].map(stageOf)).toEqual([1, 1, 2, 3, 4, 5, 5]);
    for (const level of [10, 27, 52, 80]) {
      expect(CABINS.some((cabin) => cabin.fromLevel === level)).toBe(true);
    }
  });

  it("opens no cabin on the day of a new age", () => {
    const ages = new Set<number>(AGES.slice(1).map(({ fromLevel }) => fromLevel));
    expect(CABINS.filter(({ fromLevel }) => ages.has(fromLevel))).toEqual([]);
  });
});

describe("the highest level ever reached", () => {
  it("holds up a growth that has become smaller, and changes no other", () => {
    const small = { tenths: 300, days: 1 };
    expect(levelOf(raisedToLevel(small, 20))).toBe(20);
    expect(raisedToLevel(small, 20).days).toBe(1);
    expect(raisedToLevel(small, 2)).toBe(small);
    expect(levelOf(raisedToLevel(small, 900))).toBe(100);
  });
});
