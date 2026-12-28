// Where every gift of the hedgehog is, and what moves when one of them does.
import { GIFTS, holdingOf } from "@app/core/companion";
import { describe, expect, it } from "vitest";
import { medalOf } from "../medal-codes.ts";
import {
  arrange as arrangeAll,
  fitsIn,
  type KeptThings,
  movesFor,
  placeOfThing,
} from "./arrangement.ts";
import { fits, type GiftPlace, placesIn, spotOf } from "./gift-places.ts";

/** Level 5 has given the boat picture, the mug, the tulip and the lights. */
const things = (...kept: readonly (readonly [string, string?])[]): KeptThings =>
  new Map(kept.map(([code, place]) => [code, place]));

/** The room of somebody who has earned nothing yet. */
const arrange = (level: number, kept: KeptThings) => arrangeAll({ level, steps: 0 }, kept, []);
const AT_HOME: readonly GiftPlace[] = placesIn("home");

describe("the room of a hedgehog at level 5", () => {
  it("has all four gifts waiting, the first one first", () => {
    const all = ["boat-picture", "mug", "tulip", "lights"];
    expect(arrange(5, things())).toEqual({
      waiting: all,
      inSea: ["furn.drift.rug"],
      chest: [],
      medals: [],
      placed: new Map(),
    });
  });

  it("shows what was put somewhere and keeps the rest in the chest", () => {
    const room = arrange(5, things(["mug", "desk"], ["tulip"]));
    expect(room.waiting).toEqual(["boat-picture", "lights"]);
    expect(room.chest).toEqual(["tulip"]);
    expect(placeOfThing(room, "mug")).toBe("desk");
    expect(placeOfThing(room, "tulip")).toBeUndefined();
  });

  it("loses nothing that it cannot place", () => {
    const { chest, placed } = arrange(
      5,
      // A place of a newer version, a mug on a nail, and a thing that this version has never heard of.
      things(["tulip", "attic-1"], ["mug", "left-wall-1"], ["time-machine", "floor"]),
    );
    expect(chest).toEqual(["mug", "tulip"]);
    expect(placed.size).toBe(0);
  });

  it("shows the later gift where two devices have put two into one place", () => {
    const { chest, placed } = arrange(5, things(["tulip", "desk"], ["mug", "desk"]));
    expect(placed.get("desk")).toBe("tulip");
    expect(chest).toEqual(["mug"]);
  });

  it("still has a gift that was unwrapped at a higher level on another device", () => {
    expect(arrange(1, things(["crown"])).chest).toEqual(["crown"]);
  });
});

describe("moving a thing", () => {
  const room = arrange(5, things(["mug", "desk"], ["tulip", "sill"], ["boat-picture", "shelf-1"]));

  it("to a free place changes nothing else", () => {
    expect(movesFor(room, "mug", "floor")).toEqual([{ code: "mug", place: "floor" }]);
    expect(movesFor(room, "mug", undefined)).toEqual([{ code: "mug", place: undefined }]);
  });

  it("to a taken place lets the two change places", () => {
    expect(movesFor(room, "mug", "sill")).toEqual([
      { code: "tulip", place: "desk" },
      { code: "mug", place: "sill" },
    ]);
  });

  it("puts the other into the chest where it does not fit", () => {
    const wall = arrange(5, things(["boat-picture", "left-wall-1"], ["mug", "desk"]));
    expect(movesFor(wall, "boat-picture", "desk")).toEqual([
      { code: "mug", place: undefined },
      { code: "boat-picture", place: "desk" },
    ]);
  });

  it("to the place where it is keeps it there", () => {
    expect(movesFor(room, "mug", "desk")).toEqual([{ code: "mug", place: "desk" }]);
  });
});

describe("the places", () => {
  it("have at least two for everything that stands or hangs, and one for garlands", () => {
    const placesFor = (code: (typeof GIFTS)[number]["code"]): number =>
      AT_HOME.filter((place) => fits(code, place)).length;
    for (const { code } of GIFTS) {
      expect(placesFor(code)).toBeGreaterThanOrEqual(holdingOf(code) === "garland" ? 1 : 2);
    }
  });

  it("do not lie over one another, but for the rug, which lies under everything", () => {
    const boxes = AT_HOME.filter((place) => place !== "rug").map(spotOf);
    const overlap = boxes.flatMap((one, index) =>
      boxes.slice(index + 1).filter(({ on, box }) => {
        const isApart =
          one.box.x + one.box.width <= box.x ||
          box.x + box.width <= one.box.x ||
          one.box.y + one.box.height <= box.y ||
          box.y + box.height <= one.box.y;
        return on === one.on && !isApart;
      }),
    );
    expect(overlap).toEqual([]);
  });
});

describe("the rewards in the room", () => {
  const [first, second] = [medalOf("day-1"), medalOf("books-1")];
  const room = arrangeAll({ level: 5, steps: 0 }, things(["mug", "desk"], [first, "left-wall-1"]), [
    first,
    second,
  ]);

  it("lie ready as soon as they are earned, and hang where the reader has put them", () => {
    expect(room.medals).toEqual([second]);
    expect(placeOfThing(room, first)).toBe("left-wall-1");
    expect(room.chest).toEqual([]);
  });

  it("go on a nail and on a board, but not along the ceiling", () => {
    expect([fits(first, "right-wall-1"), fits(first, "shelf-1"), fits(first, "garland")]).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("send a mug back into the chest that has no foot on their nail", () => {
    expect(movesFor(room, first, "desk")).toEqual([
      { code: "mug", place: undefined },
      { code: first, place: "desk" },
    ]);
  });

  it("are not there before they are earned, whatever another device has kept", () => {
    expect(arrange(5, things([first, "desk"])).placed.size).toBe(0);
  });
});

describe("the later cabins", () => {
  const drift = "furn.drift.rug";
  const mug = ["mug", "galley:shelf-1"] as const;

  it("hold what was put into them once they are open", () => {
    expect(placeOfThing(arrange(10, things(mug)), "mug")).toBe("galley:shelf-1");
    expect(arrange(9, things(mug)).chest).toEqual(["mug"]);
  });

  it("have a place for every kind of thing, and none lies over another", () => {
    const places = placesIn("galley");
    expect(new Set(places.flatMap((place) => spotOf(place).takes)).size).toBe(5);
    expect(places.every((place) => place.startsWith("galley:"))).toBe(true);
  });

  it("get their furniture from the sea, the newest on top of the chest", () => {
    const all = (kept: KeptThings) => arrangeAll({ level: 10, steps: 12 }, kept, []);
    expect(all(things()).inSea).toHaveLength(3);
    const { inSea, chest } = all(things([drift], ["furn.drift.storm-lamp"], ["mug"]));
    expect(inSea).toHaveLength(1);
    expect(chest).toEqual(["furn.drift.storm-lamp", drift, "mug"]);
  });

  it("take a large thing only where there is a floor for it", () => {
    expect(fitsIn("home")("furn.drift.sea-chest")).toBe(false);
    expect(fitsIn("galley")("furn.drift.sea-chest")).toBe(true);
  });
});
