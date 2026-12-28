// The fixed parts of the room, each a picture of its own, and where each lies: on the walls in the units of the wall, else on
// the picture of 390 by 844. What the reading changes is drawn over them.
import { type GiftCode, levelOfGift } from "@app/core/companion";
import type { ThingCode } from "../thing-codes.ts";
import autumnLeaves from "./pictures/room-autumn-leaves.svg";
import basket from "./pictures/room-basket.svg";
import behind from "./pictures/room-behind.svg";
import bookcase from "./pictures/room-bookcase.svg";
import closedBook from "./pictures/room-closed-book.svg";
import flags from "./pictures/room-flags.svg";
import front from "./pictures/room-front.svg";
import gifts from "./pictures/room-gifts.svg";
import lateGifts from "./pictures/room-gifts-late.svg";
import globe from "./pictures/room-globe.svg";
import aside from "./pictures/room-aside.svg";
import ground from "./pictures/room-ground.svg";
import lamps from "./pictures/room-lamps.svg";
import leftBeyond from "./pictures/room-left-beyond.svg";
import leftFurther from "./pictures/room-left-further.svg";
import leftWall from "./pictures/room-left-wall.svg";
import lights from "./pictures/room-lights.svg";
import lightsLit from "./pictures/room-lights-lit.svg";
import lit from "./pictures/room-lit.svg";
import openBook from "./pictures/room-open-book.svg";
import paperStars from "./pictures/room-paper-stars.svg";
import porthole from "./pictures/room-porthole.svg";
import rightBeyond from "./pictures/room-right-beyond.svg";
import rightFurther from "./pictures/room-right-further.svg";
import rightWall from "./pictures/room-right-wall.svg";
import rug from "./pictures/room-rug.svg";
import seasons from "./pictures/room-seasons.svg";
import teapot from "./pictures/room-teapot.svg";
import wallGlow from "./pictures/room-wall-glow.svg";
import window from "./pictures/room-window.svg";
import type { Box } from "./places.ts";

interface PlacedPicture extends Box {
  readonly src: string;
}

const placed = (
  src: string,
  x: number,
  y: number,
  width: number,
  height: number,
): PlacedPicture => ({
  src,
  x,
  y,
  width,
  height,
});
/** The whole room, with what stands out of the picture on both sides. */
const inRoom = (src: string): PlacedPicture => placed(src, -130, 0, 650, 844);
const onWall = (src: string): PlacedPicture => placed(src, 0, 0, 352, 336);
/** The wall beyond its edges, with the ceiling and the floor. */
const aroundWall = (src: string): PlacedPicture => placed(src, -400, -300, 1152, 1200);

/** Every fixed part of the room by its name, with its place. */
export const PICTURES = {
  /** The floor and the upper edge of the walls, as far as the widest page shows them while the room is small. */
  ground: placed(ground, -1605, 0, 3600, 2400),
  /** What hangs and stands beside the room on a wide page. */
  aside: placed(aside, -600, 0, 1590, 844),
  /** Until the reader has laid another one there. */
  rug: inRoom(rug),
  behind: inRoom(behind),
  openBook: inRoom(openBook),
  closedBook: inRoom(closedBook),
  lamps: inRoom(lamps),
  front: inRoom(front),
  lights: inRoom(lights),
  lightsLit: inRoom(lightsLit),
  flags: inRoom(flags),
  paperStars: inRoom(paperStars),
  autumnLeaves: inRoom(autumnLeaves),
  /** All that shines when it is dark. */
  lit: inRoom(lit),
  leftWall: onWall(leftWall),
  rightWall: onWall(rightWall),
  /** The wall where it goes on to the side of a wide page. */
  leftFurther: placed(leftFurther, -1741, 0, 1742, 336),
  rightFurther: placed(rightFurther, 351, 0, 1742, 336),
  leftBeyond: aroundWall(leftBeyond),
  rightBeyond: aroundWall(rightBeyond),
  /** The light of the lamps on a wall. */
  wallGlow: aroundWall(wallGlow),
  /** The frame of the window, and the board below it. */
  porthole: placed(porthole, 76, 90, 120, 120),
  window: placed(window, 70, 200, 130, 22),
  bookcase: placed(bookcase, 136, 140, 108, 196),
  // Each on the board that it has while there are few books.
  globe: placed(globe, 141, 220, 98, 38),
  teapot: placed(teapot, 141, 257.2, 98, 38),
  basket: placed(basket, 141, 294.4, 98, 38),
} as const satisfies Readonly<Record<string, PlacedPicture>>;

/** The gifts of the levels from here on have a file of their own: few readers need it in their first year. */
const LATE_FROM = 52;

/**
 * Returns the drawing of a gift, which is a part of a file with many. A garland is there too, as small as it lies in the chest.
 */
export const drawingOfGift = (code: GiftCode): string =>
  `${levelOfGift(code) < LATE_FROM ? gifts : lateGifts}#${code}`;

/** The file with the gifts that everybody gets first. */
export const FIRST_GIFTS: string = gifts;

/** The file with what each season brings before the window, each under its name, on a sheet of 110 by 134. */
export const SEASON_PICTURES: string = seasons;

/** The pictures of one garland. */
export interface GarlandPictures {
  readonly picture: keyof typeof PICTURES;
  /** What shines of it when the lamps are lit. */
  readonly lit?: keyof typeof PICTURES;
}

/** The garlands as they go along the ceiling. */
export const GARLANDS = {
  lights: { picture: "lights", lit: "lightsLit" },
  flags: { picture: "flags" },
  "paper-stars": { picture: "paperStars" },
  "autumn-leaves": { picture: "autumnLeaves" },
} as const satisfies Readonly<Partial<Record<GiftCode, GarlandPictures>>>;

/** Tells a garland from other things. */
export const isGarland = (code: ThingCode): code is keyof typeof GARLANDS => code in GARLANDS;
