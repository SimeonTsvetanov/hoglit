// Where the room stands on its page, and what moves when something comes near: the whole picture for a thing on the floor, one
// wall for a thing that hangs on it. Only places and sizes; `ui/scene.tsx` turns them into transforms.
import { type Box, isWall, type NearThing, PLACE_OF, SEEN_OF_WALL, type Wall } from "./places.ts";
import { type GiftPlace, spotOf } from "./gift-places.ts";
import { type NearPlace, spotIn, wallFor } from "./near-place.ts";

/** How a drawing lies on what it stands on: its upper left corner, and how much larger it is. */
export interface Placing {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

/** The sizes that were measured, in pixels of the page. */
export interface RoomSizes {
  readonly page: Pick<Box, "width" | "height">;
  /** The name of the hedgehog in the upper corner. It lies over no thing. */
  readonly name: Box;
  /** The words that stand over the room, or `undefined` while there are none. */
  readonly panel: Box | undefined;
}

/** What the reader sees of the room now. */
export interface RoomView {
  /** Where the picture of 390 by 844 lies on the page. */
  readonly room: Placing;
  /** The wall that faces the reader, and where it lies in the picture. */
  readonly wall: (Placing & { readonly name: Wall }) | undefined;
}

const PICTURE = { width: 390, height: 844 };
/** The middle of what matters on the picture: from the corner of the walls down to the floor before the last thing. */
const MIDDLE = { x: 195, y: 400 };
/** A page that is much lower than wide shows the middle of the room, larger than it would fit. */
const LYING = { most: 480, width: 0.5, height: 0.8, middle: 440 };
const AIR = 12;
/** From the garland to the last thing on the floor: what the reader sees while the things are arranged. */
const ALL_PLACES: Box = { x: 0, y: 56, width: 390, height: 656 };
/** So much of the bare wall may be seen beside what hangs on it, in the units of the wall. */
const BESIDE = 30;

/** From the highest thing on a wall to the lowest on the floor, and the thing farthest to the left. */
const THINGS_FROM = { x: 8, y: 130, height: 570 };

/** Lays the room on its page: as wide as the page, and on a wide one as high as shows all of it. */
export function placeRoom({ page: { width, height }, name }: Omit<RoomSizes, "panel">): Placing {
  const isLying = height < LYING.most && width > height;
  if (isLying) {
    const scale = Math.min(width * LYING.width, height * LYING.height) / PICTURE.width;
    return { x: width / 2 - MIDDLE.x * scale, y: height / 2 - LYING.middle * scale, scale };
  }
  const usual = Math.min(width, height * 0.6) / PICTURE.width;
  const nameEnds = name.y + name.height + AIR / 2;
  const isBesideName = width / 2 + (THINGS_FROM.x - MIDDLE.x) * usual > name.x + name.width;
  const scale = isBesideName ? usual : Math.min(usual, (height - nameEnds) / THINGS_FROM.height);
  const middle = height / 2 - MIDDLE.y * scale;
  return {
    x: width / 2 - MIDDLE.x * scale,
    y: isBesideName ? middle : Math.max(middle, nameEnds - THINGS_FROM.y * scale),
    scale,
  };
}

/** Returns the part of the page that the words leave free: above them, or on their left where they stand beside the room. */
function freePart({ page, panel }: RoomSizes): Box {
  const whole = { x: 0, y: 0, ...page };
  if (panel === undefined) return whole;
  const isBeside = panel.x > page.width * 0.4 && page.height < LYING.most;
  return isBeside ? { ...whole, width: panel.x } : { ...whole, height: panel.y };
}

const between = (least: number, value: number, most: number): number =>
  least > most ? (least + most) / 2 : Math.max(least, Math.min(value, most));

/** Works out how the room and its walls lie while `near` is near. */
export function viewRoom(sizes: RoomSizes, near: NearPlace | undefined): RoomView {
  const room = placeRoom(sizes);
  if (near === undefined) return { room, wall: undefined };
  const free = freePart(sizes);
  if (near === "arrange") return { room: placeAll(free, room.scale), wall: undefined };
  const wall = wallFor(near);
  const thing = boxNear(near);
  if (wall === undefined) return { room: thing ? placeNear(thing, free, room.scale) : room, wall };
  // A gift on a wall is seen among the others that hang there: the wall stays as it is.
  const flat = placeWall(wall, spotIn(near) === undefined ? thing : undefined, free);
  // The wall lies on the picture, which keeps its place on the page.
  return {
    room,
    wall: {
      name: wall,
      x: (flat.x - room.x) / room.scale,
      y: (flat.y - room.y) / room.scale,
      scale: flat.scale / room.scale,
    },
  };
}

/** Where the thing with a function stands in every later cabin. */
export const FIXTURE: Box = { x: 246, y: 372, width: 144, height: 144 };

/** Works out how a later cabin lies while `near` is near. Its walls never turn. */
export function viewCabin(sizes: RoomSizes, near: NearPlace | undefined): RoomView {
  const room = placeRoom(sizes);
  if (near === undefined) return { room, wall: undefined };
  const free = freePart(sizes);
  if (near === "arrange") return { room: placeAll(free, room.scale), wall: undefined };
  const place = spotIn(near);
  const thing = near === "fixture" ? FIXTURE : place && boxOnPicture(place);
  return { room: thing ? placeNear(thing, free, room.scale) : room, wall: undefined };
}

/** Where the walls stand on the picture (ui/room.css), and which way they lean. */
const STANDS = { leftWall: { x: -109.83, y: 240, up: -1 }, rightWall: { x: 195, y: 64, up: 1 } };
const LEAN = 0.5;
const NARROWER = 0.866;

/** Returns the part of the picture that a place takes up, also of one on a wall. */
function boxOnPicture(place: GiftPlace): Box {
  const { on, box } = spotOf(place);
  if (on === "floor") return box;
  const wall = STANDS[on];
  const highest = wall.up < 0 ? box.x + box.width : box.x;
  return {
    x: wall.x + box.x * NARROWER,
    y: wall.y + box.y + wall.up * highest * LEAN,
    width: box.width * NARROWER,
    height: box.height + box.width * LEAN,
  };
}

/** Returns where the thing is that is near, or `undefined` for a wall. */
function boxNear(near: Exclude<NearPlace, "arrange">): Box | undefined {
  const place = spotIn(near);
  if (place !== undefined) return spotOf(place).box;
  if (near === "fixture") return undefined; // no such thing in the first cabin
  return isWall(near) ? undefined : PLACE_OF[near as Exclude<NearThing, Wall>].box;
}

/** Shows the whole room in the free part, never larger than it was. */
function placeAll(free: Box, scale: number): Placing {
  const fits = Math.min(free.width / ALL_PLACES.width, (free.height - AIR) / ALL_PLACES.height);
  return centre(ALL_PLACES, free, Math.min(scale, fits));
}

/** Puts something from the floor into the free part, about twice as large. */
function placeNear(thing: Box, free: Box, scale: number): Placing {
  const largest = Math.min(
    (free.width - 2 * AIR) / thing.width,
    (free.height - 2 * AIR) / thing.height,
  );
  const near = Math.min(scale * 1.9, largest);
  // A little towards the hedgehog, so that a thing at the edge is seen with the room around it, but never cut off.
  const leaning = (from: number, length: number, middle: number, room: number): number => {
    const at = from + length / 2;
    const spare = Math.max(0, (room / near - length) / 2);
    return at + between(-spare, (middle - at) * 0.22, spare);
  };
  const x = leaning(thing.x, thing.width, MIDDLE.x, free.width);
  const y = leaning(thing.y, thing.height, 500, free.height);
  return centre({ x, y, width: 0, height: 0 }, free, near);
}

function placeWall(wall: Wall, thing: Box | undefined, free: Box): Placing {
  const seen = SEEN_OF_WALL[wall];
  const whole = Math.min(free.width / seen.width, free.height / seen.height, 2.2);
  if (thing === undefined) return centre(seen, free, whole);
  const fits = Math.min(
    (free.width - 2 * AIR) / thing.width,
    (free.height - 2 * AIR) / thing.height,
  );
  const scale = Math.min(whole * 1.4, fits, 2.9);
  // In the middle, but never so far that the edge of what hangs on the wall wanders to the middle too.
  const middleOf = (from: number, length: number, at: number, room: number): number => {
    const half = room / scale / 2;
    return between(from + half - BESIDE, at, from + length - half + BESIDE);
  };
  const x = middleOf(seen.x, seen.width, thing.x + thing.width / 2, free.width);
  const y = middleOf(seen.y, seen.height, thing.y + thing.height / 2, free.height);
  return centre({ x, y, width: 0, height: 0 }, free, scale);
}

/** Lays the middle of a part of a drawing onto the middle of a part of the page. */
function centre(part: Box, on: Box, scale: number): Placing {
  return {
    x: on.x + on.width / 2 - (part.x + part.width / 2) * scale,
    y: on.y + on.height / 2 - (part.y + part.height / 2) * scale,
    scale,
  };
}
