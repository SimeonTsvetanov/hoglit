// One part of the drawing of a cabin, where it belongs.
import type { ReactNode } from "react";
import type { FurnishedCabin } from "../../room/gift-places.ts";
import type { Box } from "../../room/places.ts";
import { CABIN_PICTURES } from "../pictures.ts";

const PICTURE: Box = { x: 0, y: 0, width: 390, height: 844 };
const WALL: Box = { x: 0, y: 0, width: 352, height: 336 };
const FIXTURE: Box = { x: 246, y: 372, width: 144, height: 144 };

/** Every part by its name in the file, with its place: those of a wall in the units of the wall. */
const PARTS = {
  left: WALL,
  right: WALL,
  /** What is around the window. It is drawn as somebody sees it who stands before it. */
  frame: WALL,
  "cosy-left": WALL,
  "cosy-right": WALL,
  floor: PICTURE,
  "cosy-floor": PICTURE,
  front: PICTURE,
  /** What is seen beside the picture on a wide page. */
  wide: { x: -600, y: 0, width: 1590, height: 844 },
  fixture: FIXTURE,
  "fixture-on": FIXTURE,
  "plain-rug": { x: 89, y: 545, width: 212, height: 122 },
} as const satisfies Readonly<Record<string, Box>>;

/** Puts a part where it belongs. One that a cabin does not have draws nothing. */
export function Part(props: {
  readonly of: FurnishedCabin;
  readonly name: keyof typeof PARTS;
}): ReactNode {
  return <use href={`${CABIN_PICTURES[props.of]}#${props.name}`} {...PARTS[props.name]} />;
}
