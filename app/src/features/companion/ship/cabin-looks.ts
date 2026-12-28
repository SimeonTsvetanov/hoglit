// The colours of the walls and the floor of each cabin, and those of the paints. Its drawings are in pictures/.
import type { FurnishedCabin } from "../room/gift-places.ts";

/** The colours of a cabin. */
export interface CabinLook {
  /** The planks of the wall, every second one a little darker, and the line between them. */
  readonly wall: string;
  readonly wall2: string;
  readonly line: string;
  /** The panel below, and its grooves. */
  readonly low: string;
  readonly low2: string;
  readonly trim: string;
  readonly floor: string;
  readonly board: string;
}

/** Returns the colour of a board: that of the paint for wood where the reader has chosen one. */
export const paintedBoard = (own: string): string => `var(--w1, ${own})`;

/** Every cabin that is drawn from this table. The first one has pictures of its own. */
export const CABIN_LOOKS: Readonly<Record<FurnishedCabin, CabinLook>> = {
  galley: {
    wall: "#D8EFE2",
    wall2: "#C6E5D6",
    line: "#A9D2BF",
    low: "#4FA79B",
    low2: "#3C8F85",
    trim: "#C97A52",
    floor: "#E5AE7D",
    board: "#C88253",
  },
  library: {
    wall: "#F6DDB0",
    wall2: "#EFD09A",
    line: "#DDB377",
    low: "#9A5230",
    low2: "#7F3F25",
    trim: "#7A3D24",
    floor: "#CC8A5B",
    board: "#A5653D",
  },
  music: {
    wall: "#F0DAF1",
    wall2: "#E5C8E8",
    line: "#CFA6D4",
    low: "#A85FA5",
    low2: "#8D478B",
    trim: "#7A2450",
    floor: "#E0A479",
    board: "#C07D55",
  },
  finds: {
    wall: "#D3EBF5",
    wall2: "#C0E0EE",
    line: "#9BC8DD",
    low: "#5296C4",
    low2: "#3D7DAB",
    trim: "#C97A52",
    floor: "#E6BE8B",
    board: "#C79A66",
  },
  guest: {
    wall: "#FBDAD4",
    wall2: "#F6CAC3",
    line: "#E5A79F",
    low: "#DD8079",
    low2: "#C5655F",
    trim: "#A85C38",
    floor: "#E3AB7D",
    board: "#C5835A",
  },
  chart: {
    wall: "#F0E2C2",
    wall2: "#E7D5AC",
    line: "#CDB581",
    low: "#35648F",
    low2: "#264E74",
    trim: "#8E4A2C",
    floor: "#C98A5B",
    board: "#A2663F",
  },
  garden: {
    wall: "#E1F2CF",
    wall2: "#D2EABB",
    line: "#A9CF8D",
    low: "#6BA56C",
    low2: "#518B56",
    trim: "#FFF3DE",
    floor: "#E2B684",
    board: "#FFFDF6",
  },
  lookout: {
    wall: "none",
    wall2: "none",
    line: "none",
    low: "#C97A48",
    low2: "#A85C38",
    trim: "#8E4A2C",
    floor: "#DFA475",
    board: "#C07E54",
  },
};

/** Three shades of each paint: the light one, the usual one and the dark one. */
const PAINT_SHADES: Readonly<Record<string, readonly [string, string, string]>> = {
  "paint.cloth.sunny": ["#FFE58A", "#FFC93D", "#E09A1E"],
  "paint.wood.snow": ["#FFFFFF", "#F6EFE4", "#D8C9B5"],
  "paint.wood.honey": ["#F9CB74", "#E8A63C", "#B97718"],
  "paint.cloth.sea-green": ["#8FE0D6", "#36A89F", "#24857E"],
  "paint.cloth.berry": ["#F58AA8", "#D93A6A", "#A3224B"],
  "paint.wood.walnut": ["#A06848", "#7A4630", "#53291A"],
  "paint.cloth.sky": ["#A9D8F6", "#5AA9E0", "#3579B0"],
  "paint.wood.mint": ["#B4E6CD", "#7CC8A4", "#4F9A78"],
  "paint.cloth.midnight": ["#7C82D6", "#3B3F8F", "#262961"],
  "paint.wood.rose": ["#F8C3D0", "#E58FA8", "#BC5F7C"],
  "paint.cloth.gold": ["#FFF0A8", "#E9B949", "#B8862A"],
  "paint.wood.gold": ["#FFE08A", "#D9A32E", "#9C6E12"],
};

/** Returns the three shades of a paint, the usual one in the middle, or `undefined` for one that this version does not know. */
export const shadesOf = (paint: string | undefined): readonly string[] | undefined =>
  paint === undefined ? undefined : PAINT_SHADES[paint];
