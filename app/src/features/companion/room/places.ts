// Where each thing of the room is, for the finger and for the camera. The numbers are those of the drawings: on a wall from its
// upper left corner, on the floor of the picture of 390 by 844.

/** The two walls. */
export const WALLS = ["leftWall", "rightWall"] as const;
/** One of the two walls. */
export type Wall = (typeof WALLS)[number];

/** The things that lead somewhere, in the order in which a screen reader meets them. */
export const THINGS = [
  "bookcase",
  "calendar",
  "clock",
  "window",
  "ruler",
  "desk",
  "gift",
  "gramophone",
  "lighthouse",
  "jar",
  "bed",
] as const;
/** Something in the room that has a function. */
export type Thing = (typeof THINGS)[number];

/** What can come near and has something to say: a wall with all that hangs on it, or one thing. */
export type NearThing = Wall | Thing;

/** What the reader is occupied with: something near, or the whole room while its things are arranged. */
export type NearPlace = NearThing | "arrange";

/** A part of a drawing. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface PlaceOfThing {
  readonly on: Wall | "floor";
  /** What a finger can hit. */
  readonly box: Box;
  /** Where in the box a small light shows that it can be tapped: beside what one looks at. */
  readonly light: Pick<Box, "x" | "y">;
}

const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });
const light = (x: number, y: number): PlaceOfThing["light"] => ({ x, y });

/** Where each thing stands, and how much of the picture answers a tap. */
export const PLACE_OF: Readonly<Record<Thing, PlaceOfThing>> = {
  bookcase: { on: "leftWall", box: box(136, 140, 108, 196), light: light(54, 63) },
  calendar: { on: "leftWall", box: box(244, 64, 96, 100), light: light(83, 15) },
  clock: { on: "rightWall", box: box(10, 64, 72, 74), light: light(58, 60) },
  window: { on: "rightWall", box: box(84, 70, 95, 150), light: light(46, 100) },
  ruler: { on: "rightWall", box: box(180, 56, 43, 180), light: light(20, 96) },
  desk: { on: "floor", box: box(228, 396, 142, 112), light: light(66, 38) },
  gift: { on: "floor", box: box(18, 580, 94, 98), light: light(38, 27) },
  gramophone: { on: "floor", box: box(113, 578, 66, 104), light: light(27, 70) },
  lighthouse: { on: "floor", box: box(321, 518, 66, 160), light: light(33, 140) },
  jar: { on: "floor", box: box(264, 644, 56, 64), light: light(28, 14) },
  bed: { on: "floor", box: box(246, 556, 74, 86), light: light(40, 40) },
};

/** What is seen of each wall in the room; the rest is behind the edge of the window. */
export const SEEN_OF_WALL: Readonly<Record<Wall, Box>> = {
  leftWall: box(127, 0, 225, 336),
  rightWall: box(0, 0, 225, 336),
};

/** Tells a wall from a thing. */
export const isWall = (place: NearPlace): place is Wall =>
  place === "leftWall" || place === "rightWall";

/** Returns the wall on which a place is, or `undefined` for what stands on the floor. */
export function wallOf(place: NearThing): Wall | undefined {
  if (isWall(place)) return place;
  const { on } = PLACE_OF[place];
  return on === "floor" ? undefined : on;
}
