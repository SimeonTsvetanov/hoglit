// What of the finds is in the jar, and what waits in the boat.
import { FINDS, findsBetween } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { recordsOf } from "../test/made-up-reading.ts";
import { type Collection, collectionOf, rarityOf } from "./collection.ts";
import { FIND_NAMES, storyOf } from "./find-names.ts";

/** Somebody who read twenty minutes on each of the last days. */
const after = (days: number, openedFinds: number): Collection =>
  collectionOf(
    recordsOf(Array.from({ length: days }, (_, daysAgo) => ({ minutes: 20, daysAgo }))),
    openedFinds,
  );

describe("the collection", () => {
  it("is empty before the first step, and nothing waits", () => {
    expect(after(0, 0)).toMatchObject({ steps: 0, waiting: [], found: 0, all: 42, newest: [] });
  });

  it("leaves in the boat what was not taken out of it", () => {
    const { steps, waiting, found, newest } = after(9, 6);
    expect(steps).toBe(9);
    expect(waiting).toEqual(findsBetween(6, 9));
    expect(found).toBe(6);
    expect(newest).toEqual(findsBetween(0, 6).toReversed());
  });

  it("counts how often each has come", () => {
    const { groups, found } = after(40, 40);
    expect(groups.common.reduce((sum, { times }) => sum + times, 0)).toBe(34);
    expect(groups.common.every(({ times }) => times > 0)).toBe(true);
    expect(groups.treasure[0]).toEqual({ code: FINDS.treasure[0], times: 1 });
    expect(found).toBe(18 + 5 + 1);
  });

  it("does not trip over a count above the steps", () => {
    expect(after(3, 50)).toMatchObject({ steps: 3, waiting: [], found: 3 });
  });

  it("says when the next rare ones come", () => {
    expect(after(5, 0).until).toEqual({ seldom: 2, treasure: 25 });
  });
});

describe("a find", () => {
  it("has a name, and a book when it is a treasure and only then", () => {
    for (const [rarity, codes] of Object.entries(FINDS)) {
      for (const code of codes) {
        expect(FIND_NAMES[code]).toBe(`find.${code}`);
        expect(rarityOf(code)).toBe(rarity);
        expect(storyOf(code)).toBe(rarity === "treasure" ? `story.${code}` : undefined);
      }
    }
  });
});
