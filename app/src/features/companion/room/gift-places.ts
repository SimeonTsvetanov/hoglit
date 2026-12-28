// Where the reader can put a gift, a piece of furniture or an earned reward: the many places of the first cabin, and the twelve that each
// other cabin has. The names of the places lie on the devices of readers: one is never
// renamed, and a new one gets a new name. Lengths are those of the drawings, as in places.ts.
import { type CabinCode, CABINS, type Holding } from "@app/core/companion";
import { holdingOfThing, type ThingCode } from "../thing-codes.ts";
import type { Box, Wall } from "./places.ts";

/** One place for one thing. */
export interface GiftSpot {
  readonly on: Wall | "floor";
  /** Where a thing is drawn: each is as wide as high. */
  readonly box: Box;
  /** What fits there. What hangs can lean on a board too. */
  readonly takes: readonly Holding[];
  /** Where it is while the wall behind it faces the reader. Only for what stands on the bookcase. */
  readonly onTurnedWall?: Box;
  /** Whether what stands there looks the other way, into the cabin. */
  readonly isMirrored?: boolean;
}

const BOARD: readonly Holding[] = ["stands", "hangs"];
const NAIL: readonly Holding[] = ["hangs"];

/** The part of a drawing that is above the board on which it stands: its sheet is 48 high, and its foot is at 46. */
const ABOVE_FOOT = 46 / 48;

/** The box of a thing whose foot is in the middle of `x`, on a board at `y`. */
const standing = (x: number, y: number, size: number): Box => ({
  x: x - size / 2,
  y: y - size * ABOVE_FOOT,
  width: size,
  height: size,
});
const hanging = (x: number, y: number, size: number): Box => ({ x, y, width: size, height: size });

/** The rug under the hedgehog. */
const RUG: Box = { x: 89, y: 545, width: 212, height: 122 };

const UPPER_BOARD = 60;
const LOWER_BOARD = 102;
const onShelf = (x: number, board: number): GiftSpot => ({
  on: "leftWall",
  box: standing(x, board, 32),
  takes: BOARD,
});

/** A wall of pictures: as many beside and below each other as there is room for. */
const onWall = (on: Wall, x: number, y: number, size: number): GiftSpot => ({
  on,
  box: hanging(x, y, size),
  takes: NAIL,
});

/** Every place of the first cabin by its permanent name, in the order in which a screen reader meets them. */
export const GIFT_PLACES = {
  garland: {
    on: "floor",
    // It hangs along both walls. Its button lies where nothing else is in any window: to the right of the corner.
    box: { x: 238, y: 104, width: 96, height: 42 },
    takes: ["garland"],
  },
  "shelf-1": onShelf(156, UPPER_BOARD),
  "shelf-2": onShelf(189, UPPER_BOARD),
  "shelf-3": onShelf(222, UPPER_BOARD),
  "shelf-4": onShelf(156, LOWER_BOARD),
  "shelf-5": onShelf(189, LOWER_BOARD),
  "shelf-6": onShelf(222, LOWER_BOARD),
  "bookcase-1": {
    on: "floor",
    box: standing(41, 316, 32),
    takes: BOARD,
    onTurnedWall: standing(155, 140, 34),
  },
  "bookcase-3": {
    on: "floor",
    box: standing(73.5, 297, 32),
    takes: BOARD,
    onTurnedWall: standing(190, 140, 34),
  },
  "bookcase-2": {
    on: "floor",
    box: standing(106, 278, 32),
    takes: BOARD,
    onTurnedWall: standing(225, 140, 34),
  },
  "left-wall-1": onWall("leftWall", 272, 168, 38),
  "left-wall-2": onWall("leftWall", 311, 168, 38),
  "left-wall-3": onWall("leftWall", 272, 214, 38),
  "left-wall-4": onWall("leftWall", 311, 214, 38),
  "right-wall-1": onWall("rightWall", 2, 143, 36),
  "right-wall-3": onWall("rightWall", 40, 143, 36),
  "right-wall-4": onWall("rightWall", 2, 184, 36),
  "right-wall-5": onWall("rightWall", 40, 184, 36),
  "right-wall-6": onWall("rightWall", 2, 225, 36),
  "right-wall-7": onWall("rightWall", 40, 225, 36),
  "right-wall-2": onWall("rightWall", 92, 223, 40),
  "right-wall-8": onWall("rightWall", 137, 223, 40),
  sill: { on: "rightWall", box: standing(162, 208, 36), takes: BOARD },
  desk: { on: "floor", box: standing(262, 414, 38), takes: BOARD },
  rug: { on: "floor", box: RUG, takes: ["rug"] },
  floor: { on: "floor", box: standing(202, 688, 42), takes: BOARD },
  "floor-2": { on: "floor", box: standing(245, 690, 42), takes: BOARD },
} as const satisfies Readonly<Record<string, GiftSpot>>;

const large = (x: number, y: number, isMirrored = false): GiftSpot => ({
  on: "floor",
  box: { x, y, width: 124, height: 124 },
  takes: ["floor"],
  isMirrored,
});
const onBoard = (x: number): GiftSpot => ({
  on: "leftWall",
  box: hanging(x, 86, 32),
  takes: BOARD,
});

/** The places of every cabin but the first one, in the order in which a screen reader meets them. */
export const CABIN_PLACES = {
  garland: GIFT_PLACES.garland,
  "shelf-1": onBoard(140),
  "shelf-2": onBoard(173),
  "shelf-3": onBoard(206),
  "left-1": onWall("leftWall", 258, 76, 46),
  "left-2": onWall("leftWall", 300, 132, 40),
  "right-1": onWall("rightWall", 10, 88, 46),
  "right-2": onWall("rightWall", 170, 88, 46),
  rug: GIFT_PLACES.rug,
  "floor-1": large(4, 412),
  "floor-2": large(266, 520, true),
  "floor-3": large(0, 566),
} as const satisfies Readonly<Record<string, GiftSpot>>;

/** The name of a place inside a cabin. */
export type CabinPlace = keyof typeof CABIN_PLACES;
/** A cabin that has these places: every one but the first. */
export type FurnishedCabin = Exclude<CabinCode, "home">;

/** The permanent name of a place. That of a later cabin begins with the code of the cabin. */
export type GiftPlace = keyof typeof GIFT_PLACES | `${FurnishedCabin}:${CabinPlace}`;

// The keys of a table are its names, which the type of `Object.keys` does not say.
const NAMES_AT_HOME = Object.keys(GIFT_PLACES) as readonly (keyof typeof GIFT_PLACES)[];
const NAMES_IN_CABIN = Object.keys(CABIN_PLACES) as readonly CabinPlace[];

const PLACES_IN: ReadonlyMap<CabinCode, readonly GiftPlace[]> = new Map(
  CABINS.map(({ code }) => [
    code,
    code === "home" ? NAMES_AT_HOME : NAMES_IN_CABIN.map((name) => `${code}:${name}` as const),
  ]),
);

const SPOTS: ReadonlyMap<string, { readonly spot: GiftSpot; readonly cabin: CabinCode }> = new Map(
  [...PLACES_IN].flatMap(([cabin, places]) =>
    places.map((place) => {
      const spot =
        place in GIFT_PLACES ? GIFT_PLACES[place as keyof typeof GIFT_PLACES] : undefined;
      return [place, { cabin, spot: spot ?? CABIN_PLACES[nameInCabin(place)] }] as const;
    }),
  ),
);

/** Returns the name of a place without that of its cabin. */
export function nameInCabin(place: GiftPlace): CabinPlace {
  return place.slice(place.indexOf(":") + 1) as CabinPlace; // because only this file makes such names
}

/** Lists the places of a cabin. */
export const placesIn = (cabin: CabinCode): readonly GiftPlace[] => PLACES_IN.get(cabin) ?? [];

/** Returns the cabin in which a place is. */
export const cabinOf = (place: GiftPlace): CabinCode => SPOTS.get(place)?.cabin ?? "home";

/** Returns the place itself, in the form that all of them share. */
export const spotOf = (place: GiftPlace): GiftSpot => SPOTS.get(place)?.spot ?? GIFT_PLACES.floor;

/** Tells the name of a place from one that only a newer version of the app knows. */
export const isGiftPlace = (name: string): name is GiftPlace => SPOTS.has(name);

/** Says whether a thing can be at a place. */
export const fits = (code: ThingCode, place: GiftPlace): boolean =>
  spotOf(place).takes.includes(holdingOfThing(code));
