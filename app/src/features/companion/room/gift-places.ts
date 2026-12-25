// Where the reader can put a gift of a level or an earned reward. The names of the places lie on the devices of readers: one is never
// renamed, and a new one gets a new name. Lengths are those of the drawings, as in places.ts.
import type { Holding } from "@app/core/companion";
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

/** Every place by its permanent name, in the order in which a screen reader meets them. */
export const GIFT_PLACES = {
  garland: {
    on: "floor",
    box: { x: 145, y: 62, width: 100, height: 48 },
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
  floor: { on: "floor", box: standing(202, 688, 42), takes: BOARD },
  "floor-2": { on: "floor", box: standing(245, 690, 42), takes: BOARD },
} as const satisfies Readonly<Record<string, GiftSpot>>;

/** The permanent name of a place. */
export type GiftPlace = keyof typeof GIFT_PLACES;

// The keys of the table are its names, which the type of `Object.keys` does not say.
/** The names of all places. */
export const GIFT_PLACE_NAMES = Object.keys(GIFT_PLACES) as readonly GiftPlace[];

/** Returns the place itself, in the form that all of them share. */
export const spotOf = (place: GiftPlace): GiftSpot => GIFT_PLACES[place];

/** Tells a name of this table from one that only a newer version of the app knows. */
export const isGiftPlace = (name: string): name is GiftPlace => Object.hasOwn(GIFT_PLACES, name);

/** Says whether a thing can be at a place. */
export const fits = (code: ThingCode, place: GiftPlace): boolean =>
  spotOf(place).takes.includes(holdingOfThing(code));
