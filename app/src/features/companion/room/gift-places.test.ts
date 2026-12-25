// The places for gifts: enough of them, none over another, and each with something that fits.
import { GIFTS } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { fits, GIFT_PLACE_NAMES, isGiftPlace, spotOf } from "./gift-places.ts";
import { PLACE_OF, THINGS } from "./places.ts";

describe("the places for gifts", () => {
  it("every gift fits somewhere, and every place takes something", () => {
    for (const { code } of GIFTS) {
      expect(
        GIFT_PLACE_NAMES.some((place) => fits(code, place)),
        code,
      ).toBe(true);
    }
    for (const place of GIFT_PLACE_NAMES) {
      expect(
        GIFTS.some(({ code }) => fits(code, place)),
        place,
      ).toBe(true);
    }
  });

  it("on a wall no place covers another, or a thing that answers a tap", () => {
    const boxes = [
      ...GIFT_PLACE_NAMES.map((name) => ({ name, ...spotOf(name) })),
      ...THINGS.map((name) => ({ name, ...PLACE_OF[name] })),
    ].filter(({ on }) => on !== "floor");
    const covered = boxes.flatMap((one, index) =>
      boxes.slice(index + 1).flatMap((other) => {
        const [a, b] = [one.box, other.box];
        const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        const isCovered = one.on === other.on && wide > 1 && high > 1;
        return isCovered ? [`${one.name} and ${other.name}`] : [];
      }),
    );
    expect(covered).toEqual(["sill and window"]); // it stands before the pane, and over its button
  });

  it("knows its own names, and no others", () => {
    expect(isGiftPlace("sill")).toBe(true);
    expect([isGiftPlace("roof"), isGiftPlace("toString")]).toEqual([false, false]);
  });
});
