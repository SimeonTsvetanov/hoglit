// The furniture that comes out of the sea, one piece with every sixth step, always in the same order: nobody wins or loses by luck,
// and two devices pull out the same.
import type { Holding } from "./gifts.ts";

/** Six pieces that belong together. */
interface SetRow {
  /** The step that brings the first piece. The others follow, one with every sixth step. */
  readonly fromStep: number;
  /** The pieces in the order in which they come, each with where it can be. */
  readonly pieces: Readonly<Record<string, Holding>>;
}

/** So many steps lie between two pieces of a set. */
export const STEPS_BETWEEN_FURNITURE = 6;

/**
 * Every set by its permanent name, in the order in which they come. The first ten come one after the other in the first year.
 * Each of the others begins when the cabin has opened for which it was made. No name is ever changed, no piece moves to another
 * step, and a set whose steps somebody has reached never gets another piece.
 */
export const FURNITURE_SETS = {
  drift: {
    fromStep: 0, // before anything is read: the first cast of the rod
    pieces: {
      rug: "rug",
      "storm-lamp": "stands",
      lifebuoy: "hangs",
      "sea-chest": "floor",
      "barrel-seat": "floor",
      hammock: "floor",
    },
  },
  galley: {
    fromStep: 33,
    pieces: {
      stove: "floor",
      kettle: "stands",
      table: "floor",
      pans: "hangs",
      "checked-rug": "rug",
      cupboard: "floor",
    },
  },
  reading: {
    fromStep: 69,
    pieces: {
      armchair: "floor",
      "floor-lamp": "floor",
      "book-stack": "stands",
      "cuckoo-clock": "hangs",
      "book-rug": "rug",
      "ladder-shelf": "floor",
    },
  },
  music: {
    fromStep: 105,
    pieces: {
      piano: "floor",
      "record-rack": "floor",
      metronome: "stands",
      guitar: "hangs",
      "note-rug": "rug",
      "drum-seat": "floor",
    },
  },
  cloud: {
    fromStep: 141,
    pieces: {
      bed: "floor",
      "night-stand": "floor",
      "moon-rug": "rug",
      "star-mobile": "hangs",
      teddy: "stands",
      pouf: "floor",
    },
  },
  forest: {
    fromStep: 177,
    pieces: {
      "stump-table": "floor",
      "mushroom-seat": "floor",
      tent: "floor",
      "moss-rug": "rug",
      "leaf-wreath": "hangs",
      "acorn-lamp": "stands",
    },
  },
  treasure: {
    fromStep: 213,
    pieces: {
      "display-case": "floor",
      globe: "floor",
      "gold-chest": "floor",
      "map-rug": "rug",
      "crossed-oars": "hangs",
      "coin-jar": "stands",
    },
  },
  winter: {
    fromStep: 249,
    pieces: {
      fireplace: "floor",
      "rocking-chair": "floor",
      sledge: "floor",
      "snow-rug": "rug",
      stockings: "hangs",
      cocoa: "stands",
    },
  },
  sweet: {
    fromStep: 285,
    pieces: {
      "cake-table": "floor",
      "donut-seat": "floor",
      "candy-machine": "floor",
      "biscuit-rug": "rug",
      "cookie-clock": "hangs",
      cupcake: "stands",
    },
  },
  picnic: {
    fromStep: 321,
    pieces: {
      "basket-table": "floor",
      "parasol-chair": "floor",
      swing: "floor",
      "picnic-rug": "rug",
      "sunflower-wreath": "hangs",
      lemonade: "stands",
    },
  },
  guest: {
    fromStep: 459, // level 52 begins with step 456
    pieces: {
      "bunk-bed": "floor",
      "tea-table": "floor",
      suitcases: "floor",
      "welcome-rug": "rug",
      "coat-hooks": "hangs",
      teacups: "stands",
    },
  },
  chart: {
    fromStep: 757, // level 66 begins with step 754
    pieces: {
      "chart-table": "floor",
      binnacle: "floor",
      "captain-chair": "floor",
      "compass-rug": "rug",
      pennants: "hangs",
      "ink-and-quill": "stands",
    },
  },
  garden: {
    fromStep: 1_132, // level 80 begins with step 1129
    pieces: {
      planter: "floor",
      fountain: "floor",
      bench: "floor",
      "leaf-rug": "rug",
      "hanging-pot": "hangs",
      "watering-can": "stands",
    },
  },
  stars: {
    fromStep: 1_517, // level 92 begins with step 1514
    pieces: {
      "telescope-stand": "floor",
      "star-sofa": "floor",
      "moon-boat": "floor",
      "galaxy-rug": "rug",
      constellation: "hangs",
      "star-jar": "stands",
    },
  },
} as const satisfies Readonly<Record<string, SetRow>>;

type Sets = typeof FURNITURE_SETS;

/** The permanent name of a set. */
export type FurnitureSet = keyof Sets;

/** The permanent code of a piece: `furn.`, its set and its own name. */
export type FurnitureCode = {
  [Set in FurnitureSet]: `furn.${Set}.${keyof Sets[Set]["pieces"] & string}`;
}[FurnitureSet];

/** One piece of furniture. */
export interface Furniture {
  readonly code: FurnitureCode;
  readonly set: FurnitureSet;
  /** Its name inside the set, which is also that of its drawing. */
  readonly piece: string;
  readonly holding: Holding;
  /** The step that brings it. 0 is there from the start. */
  readonly step: number;
}

function piecesOf([set, row]: readonly [string, SetRow]): readonly Furniture[] {
  return Object.entries(row.pieces).map(([piece, holding], index) => ({
    code: `furn.${set}.${piece}` as FurnitureCode, // because both names come from the table
    set: set as FurnitureSet,
    piece,
    holding,
    // The first cast is no step yet; the next piece comes with the third.
    step:
      row.fromStep === 0 && index > 0
        ? index * STEPS_BETWEEN_FURNITURE - 3
        : row.fromStep + index * STEPS_BETWEEN_FURNITURE,
  }));
}

/** All pieces in the order in which they come. */
export const FURNITURE: readonly Furniture[] = Object.entries(FURNITURE_SETS).flatMap(piecesOf);

const BY_CODE: ReadonlyMap<string, Furniture> = new Map(
  FURNITURE.map((piece) => [piece.code, piece]),
);

/** Lists what so many steps have brought, in the order in which it came. */
export function furnitureUpTo(steps: number): readonly FurnitureCode[] {
  return FURNITURE.filter(({ step }) => step <= steps).map(({ code }) => code);
}

/** Returns the piece that comes next, or `undefined` after the last one. */
export function nextFurniture(steps: number): Furniture | undefined {
  return FURNITURE.find(({ step }) => step > steps);
}

/** Returns all that the list says about a piece. */
export function furnitureOf(code: FurnitureCode): Furniture {
  const piece = BY_CODE.get(code) ?? FURNITURE[0];
  if (piece === undefined) {
    throw new Error("The list of the furniture is empty. Repair furniture.ts.");
  }
  return piece;
}

/** Tells a piece of this list from everything else, also from one that only a newer version of the app knows. */
export const isFurnitureCode = (code: string): code is FurnitureCode => BY_CODE.has(code);
