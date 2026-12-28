// Which piece of furniture comes with which step, for three kinds of readers too.
import { describe, expect, it } from "vitest";
import { cabinsUpTo, levelOfCabin } from "./cabins.ts";
import {
  FURNITURE,
  FURNITURE_SETS,
  furnitureOf,
  furnitureUpTo,
  isFurnitureCode,
  nextFurniture,
} from "./furniture.ts";
import { fullCodeOf } from "./full-codes.ts";
import { GIFTS, giftsUpTo } from "./gifts.ts";
import { levelOf } from "./levels.ts";
import { PAINTS, paintsOf, isPaintCode } from "./paints.ts";
import released from "./released-ship.json" with { type: "json" };

const levelAfter = (steps: number): number => levelOf({ tenths: steps * 300, days: steps });

describe("the furniture", () => {
  it("is the released one, each piece with its released step", () => {
    const now = new Map<string, number>(FURNITURE.map(({ code, step }) => [code, step]));
    for (const [code, step] of Object.entries(released.furniture)) expect(now.get(code)).toBe(step);
  });

  it("comes in sets of six: a rug, something for the wall, something small and three large pieces", () => {
    for (const { pieces } of Object.values(FURNITURE_SETS)) {
      expect(Object.values(pieces).toSorted()).toEqual([
        "floor",
        "floor",
        "floor",
        "hangs",
        "rug",
        "stands",
      ]);
    }
  });

  it("begins before anything is read, and goes on with every sixth step", () => {
    expect(furnitureUpTo(0)).toEqual(["furn.drift.rug"]);
    expect(FURNITURE.slice(0, 8).map(({ step }) => step)).toEqual([0, 3, 9, 15, 21, 27, 33, 39]);
    expect(nextFurniture(0)?.code).toBe("furn.drift.storm-lamp");
    expect(nextFurniture(100_000)).toBeUndefined();
  });

  it("never brings two pieces with one step, and always in the order of the list", () => {
    const steps = FURNITURE.map(({ step }) => step);
    expect(new Set(steps).size).toBe(steps.length);
    expect(steps).toEqual(steps.toSorted((one, other) => one - other));
  });

  it("is told from other codes", () => {
    expect(isFurnitureCode("furn.galley.stove")).toBe(true);
    expect(isFurnitureCode("furn.galley.spaceship")).toBe(false);
    expect(furnitureOf("furn.galley.stove")).toMatchObject({ set: "galley", step: 33 });
  });
});

/** Goes through the days of a reader who makes a step on so many days of a week. */
function simulate(daysOfWeek: number, days: number) {
  let steps = 0;
  let longestWait = 0;
  let wait = 0;
  const has = (): number =>
    furnitureUpTo(steps).length +
    giftsUpTo(levelAfter(steps)).length +
    cabinsUpTo(levelAfter(steps)).length;
  for (let day = 0; day < days; day += 1) {
    const before = has();
    if (day % 7 < daysOfWeek) steps += 1;
    wait = has() > before ? 0 : wait + 1;
    longestWait = Math.max(longestWait, wait);
  }
  return {
    steps,
    longestWait,
    furniture: furnitureUpTo(steps).length,
    cabins: cabinsUpTo(levelAfter(steps)).length,
  };
}

describe("what readers get", () => {
  it("in the first three months: something for the ship at least every week", () => {
    expect(simulate(7, 90)).toMatchObject({ furniture: 16, cabins: 3 });
    expect(simulate(7, 90).longestWait).toBeLessThanOrEqual(6);
    expect(simulate(4, 90)).toMatchObject({ furniture: 10, cabins: 2 });
    expect(simulate(4, 90).longestWait).toBeLessThanOrEqual(10);
    expect(simulate(2, 90)).toMatchObject({ furniture: 5, cabins: 2 });
  });

  it("in five years: the whole ship for who reads every day, and never a longer wait than between two levels", () => {
    expect(simulate(7, 5 * 365)).toMatchObject({ furniture: 84, cabins: 9 });
    expect(simulate(7, 5 * 365).longestWait).toBeLessThan(37);
    expect(simulate(4, 5 * 365).cabins).toBe(7);
  });

  it("gives every cabin a set of its own soon after it has opened", () => {
    const opensAt = (code: Parameters<typeof levelOfCabin>[0]): number => {
      let steps = 0;
      while (levelAfter(steps) < levelOfCabin(code)) steps += 1;
      return steps;
    };
    const first = { galley: "galley", library: "reading", music: "music", guest: "guest" } as const;
    for (const [cabin, set] of Object.entries(first)) {
      const last = FURNITURE_SETS[set].fromStep + 5 * 6;
      expect(last).toBeGreaterThan(opensAt(cabin as keyof typeof first));
      expect(last - opensAt(cabin as keyof typeof first)).toBeLessThanOrEqual(51);
    }
  });
});

describe("the paints", () => {
  it("are the released ones, one for each reward for hours", () => {
    expect(PAINTS.slice(0, released.paints.length)).toEqual(released.paints);
    expect(paintsOf(new Set(["hours-5", "hours-25", "books-1"]))).toEqual([
      "paint.cloth.sunny",
      "paint.wood.honey",
    ]);
    expect(isPaintCode("paint.wood.honey")).toBe(true);
    expect(isPaintCode(undefined)).toBe(false);
  });
});

describe("the full codes", () => {
  it("name every gift once, with its set", () => {
    const full = GIFTS.map(({ code }) => fullCodeOf("gift", code));
    expect(new Set(full).size).toBe(GIFTS.length);
    expect(full[0]).toBe("gift.keepsake.boat-picture");
    expect(full.at(-1)).toBe("gift.legends.golden-hedgehog");
  });

  it("tell apart what has the same short code", () => {
    expect(fullCodeOf("gift", "crown")).toBe("gift.keepsake.crown");
    expect(fullCodeOf("wear", "crown")).toBe("wear.books.crown");
    expect(fullCodeOf("find", "scallop")).toBe("find.common.scallop");
    expect(fullCodeOf("find", "crown")).toBeUndefined();
  });
});
