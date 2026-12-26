// Where the hedgehog stands while it celebrates. Only numbers, in CSS pixels of the window.
import type { Box } from "../opening/ball.ts";

/** Its size by the width and by the height of the window, and at the most. */
const SIZE = { width: 0.58, height: 0.34, most: 320 } as const;
/** So far down it stands, by the height of the window: above it is room for a gift that falls. */
const SEAT_AT = 0.7;
/** Where its seat is on its drawing. */
const SEAT = 0.9;

/** Returns the square with its drawing in the middle of the window. */
export function middleOf({
  width,
  height,
}: {
  readonly width: number;
  readonly height: number;
}): Box {
  const size = Math.min(width * SIZE.width, height * SIZE.height, SIZE.most);
  return {
    left: (width - size) / 2,
    top: height * SEAT_AT - size * SEAT,
    width: size,
    height: size,
  };
}
