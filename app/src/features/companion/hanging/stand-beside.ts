// Where the hedgehog stands to hang a thing on its nail, or to put it on a board. Only numbers, in CSS pixels of the room.
import type { Box } from "../room/places.ts";

/** The sheet of the hedgehog is so much higher than wide. */
const HIGHER = 376 / 304;
/** It is larger than the thing, but never too small to be seen, and no giant. */
const BESIDE = 1.7;
const LEAST = 108;
const MOST = 190;
/** Where the hammer hits, by the width and the height of the hedgehog. */
const HITS_AT = { x: 1.11, y: 0.42 };
/** The nail, by the height of the thing. */
const NAIL_AT = 0.08;
/** So much of the hedgehog is beside a thing that it puts down. */
const CLEAR = 0.9;
/** A step that is lower than this it takes without a ladder. */
const LEAST_LADDER = 16;

/** Where it stands. */
export interface Stand {
  readonly figure: Box;
  /** Whether it stands to the right of the thing, and looks to the left. */
  readonly isMirrored: boolean;
  /** What it stands on. Nothing when its feet are on the floor. */
  readonly ladder: Box | undefined;
}

interface Task {
  readonly thing: Box;
  /** Whether the thing hangs on a nail. */
  readonly hangs: boolean;
  readonly roomWidth: number;
  /** Where the floor is, on which the ladder stands. */
  readonly floor: number;
}

/** Finds the place on that side of the thing where the room is wider. */
export function standBeside({ thing, hangs, roomWidth, floor }: Task): Stand {
  const width = Math.min(MOST, Math.max(LEAST, thing.width * BESIDE));
  const height = width * HIGHER;
  const middle = thing.x + thing.width / 2;
  const isMirrored = middle < roomWidth / 2;
  const far = hangs ? width * HITS_AT.x : thing.width / 2 + width * CLEAR;
  const x = isMirrored ? middle + far - width : middle - far;
  const y = hangs
    ? thing.y + thing.height * NAIL_AT - height * HITS_AT.y
    : thing.y + thing.height - height;
  const figure = { x: Math.min(Math.max(x, 0), roomWidth - width), y, width, height };
  const feet = y + height;
  const wide = width * 0.5;
  const ladder = {
    x: figure.x + (width - wide) / 2,
    y: feet - 4,
    width: wide,
    height: floor - feet + 4,
  };
  return { figure, isMirrored, ladder: ladder.height > LEAST_LADDER ? ladder : undefined };
}
