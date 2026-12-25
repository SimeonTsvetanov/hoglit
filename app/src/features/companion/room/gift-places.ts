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
    box: standing(50, 311, 38),
    takes: BOARD,
    onTurnedWall: standing(164, 140, 36),
  },
  "bookcase-2": {
    on: "floor",
    box: standing(97, 284, 38),
    takes: BOARD,
    onTurnedWall: standing(214, 140, 36),
  },
  "left-wall-1": { on: "leftWall", box: hanging(249, 170, 42), takes: NAIL },
  "left-wall-2": { on: "leftWall", box: hanging(295, 170, 42), takes: NAIL },
  "right-wall-1": { on: "rightWall", box: hanging(20, 160, 52), takes: NAIL },
  "right-wall-2": { on: "rightWall", box: hanging(113, 222, 42), takes: NAIL },
  sill: { on: "rightWall", box: standing(162, 208, 36), takes: BOARD },
  desk: { on: "floor", box: standing(262, 414, 38), takes: BOARD },
  floor: { on: "floor", box: standing(222, 702, 58), takes: BOARD },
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
