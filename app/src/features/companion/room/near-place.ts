// What of the room is near, and the way back from there: from a thing on a wall to the wall, and from the wall into the room.
import { type GiftPlace, isGiftPlace, spotOf } from "./gift-places.ts";
import { isWall, type NearThing, type Wall, wallOf } from "./places.ts";

const PREFIX = "place:";

/** What the reader is occupied with: a thing, a wall, a place for gifts, or the whole room while its things are arranged. */
export type NearPlace = NearThing | `place:${GiftPlace}` | "arrange";

/** Returns how a place for gifts is called while it is near. */
export const nearSpot = (place: GiftPlace): NearPlace => `${PREFIX}${place}`;

/** Returns which place for gifts is near, or `undefined` when something else is. */
export function spotIn(near: NearPlace | undefined): GiftPlace | undefined {
  const name = near?.startsWith(PREFIX) ? near.slice(PREFIX.length) : "";
  return isGiftPlace(name) ? name : undefined;
}

/** Returns the wall that faces the reader for it. `undefined` for what stands on the floor, and for the whole room. */
export function wallFor(near: NearPlace): Wall | undefined {
  const place = spotIn(near);
  if (place !== undefined) {
    const { on, onTurnedWall } = spotOf(place);
    if (onTurnedWall) return "leftWall";
    return on === "floor" ? undefined : on;
  }
  return near === "arrange" ? undefined : wallOf(near as NearThing);
}

/**
 * Returns the way to a place that comes near, the place itself at its end. Whoever stands before a wall comes back to a wall.
 *
 * @param path - The way so far, which has two steps at most.
 */
export function comeNear(path: readonly NearPlace[], place: NearPlace): readonly NearPlace[] {
  const [first] = path;
  const isBeforeWall = first !== undefined && isWall(first);
  if (!isBeforeWall || isWall(place)) return [place];
  if (place === "arrange") return [first, place];
  const wall = wallFor(place);
  return wall === undefined ? [place] : [wall, place];
}
