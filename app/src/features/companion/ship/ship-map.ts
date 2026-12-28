// Where everything of the ship is, in the units of its drawing, and how it lies on the page. Only places and sizes.
import type { CabinCode, ShipStage } from "@app/core/companion";
import type { Placing, RoomSizes } from "../room/camera.ts";
import type { Box } from "../room/places.ts";

/** The sheet of the ship. */
export const SHIP_SHEET: Box = { x: -330, y: -470, width: 660, height: 680 };
/** How large a cabin is on it. */
const TILE = { width: 130, height: 100 };

/** The upper left corner of each cabin, and the size of the ship from which on a hull is around it. */
const AT = {
  home: { x: -65, y: -50, hull: 1 },
  galley: { x: -201, y: -50, hull: 2 },
  library: { x: 71, y: -50, hull: 2 },
  music: { x: -133, y: 62, hull: 3 },
  finds: { x: 3, y: 62, hull: 3 },
  guest: { x: -133, y: -162, hull: 4 },
  chart: { x: 3, y: -162, hull: 4 },
  garden: { x: -133, y: -274, hull: 5 },
  lookout: { x: 3, y: -300, hull: 5 },
} as const satisfies Readonly<Record<CabinCode, { x: number; y: number; hull: ShipStage }>>;

/** Returns where a cabin is. */
export const tileOf = (cabin: CabinCode): Box => ({ x: AT[cabin].x, y: AT[cabin].y, ...TILE });

/** Says whether a ship of this size has walls around a cabin. The lookout never has: it is a basket on the mast. */
export const isInHull = (cabin: CabinCode, stage: ShipStage): boolean =>
  cabin !== "lookout" && AT[cabin].hull <= stage;

/** How high the water stands at the ship: a larger one lies deeper. */
export const WATER_AT: Readonly<Record<ShipStage, number>> = {
  1: 66,
  2: 76,
  3: 118,
  4: 118,
  5: 118,
};

/** How wide the smallest boat is, which is looked at alone when the ship is told of for the first time. */
export const BOAT_WIDTH = 330;

/** Where the line of the rod goes into the water. */
export const LINE_AT_X = -212;

/** So much of the ship is always seen: from the line of the rod to the bow, and from the flag of the great ship down to its keel. */
const SEEN = { left: -236, top: -452, width: 526, height: 656 };
const AIR = 8;

/**
 * Lays the ship on its page, between the name of the hedgehog and the words below.
 *
 * @param near - How wide the ship is that alone is looked at. Without it there is room for the great ship.
 */
export function placeShip({ page, name, panel }: RoomSizes, near?: number): Placing {
  const isBeside = panel !== undefined && panel.x > page.width * 0.4 && page.height < 480;
  const width = isBeside ? panel.x : page.width;
  const bottom = isBeside || panel === undefined ? page.height : panel.y;
  // On a wide page the ship stands beside the name and not below it.
  const isBesideName = width / 2 - (SEEN.width / 2) * (bottom / SEEN.height) > name.x + name.width;
  const top = isBesideName ? 0 : name.y + name.height;
  const free = Math.max(120, bottom - top - 2 * AIR);
  const scale = Math.min(width / SEEN.width, free / SEEN.height);
  if (near === undefined) {
    const spare = (free - SEEN.height * scale) / 2;
    const x = width / 2 - (SEEN.left + SEEN.width / 2) * scale;
    return { x, y: top + AIR + spare - SEEN.top * scale, scale };
  }
  const closer = Math.min(width / near, free / (near * 0.76));
  return { x: width / 2, y: top + AIR + free / 2 + 10 * closer, scale: closer };
}
