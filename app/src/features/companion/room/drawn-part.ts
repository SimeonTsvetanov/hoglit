// Which part of a room is drawn. Its walls and its floor go on far beyond the page, for the widest monitor: on a phone that is more
// than fifty pages, and a phone that has to keep all of them ready loses pictures as soon as something moves.
import type { Placing, RoomSizes } from "./camera.ts";
import type { Box } from "./places.ts";

const PICTURE = { width: 390, height: 844 };
/**
 * So much is drawn on every side of the page, by its own width and height. The door needs it, through which the room is first seen from
 * afar (../entering/play-entering.ts), and whatever comes near: only the whole room, while it is arranged, stands still farther away.
 */
const AROUND = 0.35;

/** Returns what the page shows of the room, in the units of the picture. */
function shownOf({ width, height }: RoomSizes["page"], { x, y, scale }: Placing): Box {
  return { x: -x / scale, y: -y / scale, width: width / scale, height: height / scale };
}

const widen = ({ x, y, width, height }: Box, by: number): Box => ({
  x: x - width * by,
  y: y - height * by,
  width: width * (1 + 2 * by),
  height: height * (1 + 2 * by),
});

/** Returns the smallest part that holds both. */
function join(one: Box, other: Box): Box {
  const x = Math.min(one.x, other.x);
  const y = Math.min(one.y, other.y);
  return {
    x,
    y,
    width: Math.max(one.x + one.width, other.x + other.width) - x,
    height: Math.max(one.y + one.height, other.y + other.height) - y,
  };
}

/** Tells whether two parts are the same. */
export const isSamePart = (one: Box | undefined, other: Box): boolean =>
  one !== undefined &&
  (["x", "y", "width", "height"] as const).every(
    (side) => Math.abs(one[side] - other[side]) < 0.01,
  );

/**
 * Returns the part that has to be drawn now.
 *
 * @param before - What was drawn until now. It is never less than that: on the way back from afar the edge of it would be seen.
 */
export function drawnPart(page: RoomSizes["page"], room: Placing, before?: Box): Box {
  const shown = widen(shownOf(page, room), AROUND);
  return before === undefined ? shown : join(before, shown);
}

/** Writes it as the `clip-path` of the picture. */
export function cutTo({ x, y, width, height }: Box): string {
  const sides = [y, PICTURE.width - x - width, PICTURE.height - y - height, x];
  return `inset(${sides.map((side) => `${side.toFixed(1)}px`).join(" ")})`;
}
