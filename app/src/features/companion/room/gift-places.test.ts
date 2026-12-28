// The places for gifts: enough of them, none over another, and each with something that fits.
import { CABINS, FURNITURE, GIFTS } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { fits, isGiftPlace, placesIn, spotOf } from "./gift-places.ts";
import { PLACE_OF, THINGS } from "./places.ts";

const AT_HOME = placesIn("home");
const EVERY_THING = [...GIFTS, ...FURNITURE];

describe("the places for gifts", () => {
  it("every gift fits somewhere, and every place takes something", () => {
    for (const { code } of GIFTS) {
      expect(
        AT_HOME.some((place) => fits(code, place)),
        code,
      ).toBe(true);
    }
    for (const place of CABINS.flatMap(({ code }) => placesIn(code))) {
      expect(
        EVERY_THING.some(({ code }) => fits(code, place)),
        place,
      ).toBe(true);
    }
  });

  it("on a wall no place covers another, or a thing that answers a tap", () => {
    const boxes = [
      ...AT_HOME.map((name) => ({ name, ...spotOf(name) })),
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
    expect(isGiftPlace("galley:floor-1")).toBe(true);
    expect(isGiftPlace("home:floor-1")).toBe(false);
    expect([isGiftPlace("roof"), isGiftPlace("toString")]).toEqual([false, false]);
  });
});
