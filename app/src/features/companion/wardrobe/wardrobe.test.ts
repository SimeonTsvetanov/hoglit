// What hangs in the wardrobe.
import { CLOTHES } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { recordsOf } from "../test/made-up-reading.ts";
import { wardrobeOf } from "./wardrobe.ts";

const NOBODY_FINISHED = recordsOf([{ minutes: 25, daysAgo: 0 }]);

describe("the wardrobe", () => {
  it("is empty before the first finished book", () => {
    const { owned, fresh, all } = wardrobeOf(NOBODY_FINISHED, { seen: 0 });
    expect(owned).toEqual([]);
    expect(fresh.size).toBe(0);
    expect(all).toBe(CLOTHES.length);
  });

  it("keeps what was seen when the history is deleted", () => {
    const { owned, fresh } = wardrobeOf(NOBODY_FINISHED, { seen: 2 });
    expect(owned).toEqual(["scarf", "sunglasses"]);
    expect(fresh.size).toBe(0);
  });
});
