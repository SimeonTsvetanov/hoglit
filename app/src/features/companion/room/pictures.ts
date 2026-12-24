// The fixed parts of the room, each a picture of its own, and where each lies: on the walls in the units of the wall, else on
// the picture of 390 by 844. What the reading changes is drawn over them.
import aloePot from "./pictures/room-aloe-pot.svg";
import basket from "./pictures/room-basket.svg";
import behind from "./pictures/room-behind.svg";
import bookcase from "./pictures/room-bookcase.svg";
import closedBook from "./pictures/room-closed-book.svg";
import front from "./pictures/room-front.svg";
import globe from "./pictures/room-globe.svg";
import ground from "./pictures/room-ground.svg";
import lamps from "./pictures/room-lamps.svg";
import leftBeyond from "./pictures/room-left-beyond.svg";
import leftWall from "./pictures/room-left-wall.svg";
import lit from "./pictures/room-lit.svg";
import openBook from "./pictures/room-open-book.svg";
import rightBeyond from "./pictures/room-right-beyond.svg";
import rightWall from "./pictures/room-right-wall.svg";
import string from "./pictures/room-string.svg";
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
/** The whole room, with what a wide page shows on both sides. */
const inRoom = (src: string): PlacedPicture => placed(src, -130, 0, 650, 844);
const onWall = (src: string): PlacedPicture => placed(src, 0, 0, 352, 336);
/** The wall beyond its edges, with the ceiling and the floor. */
const aroundWall = (src: string): PlacedPicture => placed(src, -400, -300, 1152, 1200);

/** Every fixed part of the room by its name, with its place. */
export const PICTURES = {
  /** The open book on the sea, with the floor on it. */
  ground: inRoom(ground),
  behind: inRoom(behind),
  openBook: inRoom(openBook),
  closedBook: inRoom(closedBook),
  lamps: inRoom(lamps),
  front: inRoom(front),
  aloePot: inRoom(aloePot),
  string: inRoom(string),
  /** All that shines when it is dark. */
  lit: inRoom(lit),
  leftWall: onWall(leftWall),
  rightWall: onWall(rightWall),
  leftBeyond: aroundWall(leftBeyond),
  rightBeyond: aroundWall(rightBeyond),
  /** The light of the lamps on a wall. */
  wallGlow: aroundWall(wallGlow),
  window: placed(window, 70, 70, 130, 152),
  bookcase: placed(bookcase, 136, 140, 108, 196),
  // Each on the board that it has while there are few books.
  globe: placed(globe, 141, 220, 98, 38),
  teapot: placed(teapot, 141, 257.2, 98, 38),
  basket: placed(basket, 141, 294.4, 98, 38),
} as const satisfies Readonly<Record<string, PlacedPicture>>;
