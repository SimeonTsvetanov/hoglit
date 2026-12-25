// Where the room and what is near lie on the page: always inside what the words leave free.
import { describe, expect, it } from "vitest";
import { placeRoom, type RoomSizes, type RoomView, viewRoom } from "./camera.ts";
import { GIFT_PLACE_NAMES, spotOf } from "./gift-places.ts";
import { nearSpot } from "./near-place.ts";
import { PICTURES } from "./pictures.ts";
import { type Box, isWall, PLACE_OF, SEEN_OF_WALL, THINGS, WALLS } from "./places.ts";

const NAME = { x: 12, y: 12, width: 110, height: 60 };
const PHONE: RoomSizes = {
  name: NAME,
  page: { width: 390, height: 844 },
  panel: { x: 12, y: 620, width: 366, height: 212 },
};
const SMALL: RoomSizes = {
  name: NAME,
  page: { width: 320, height: 568 },
  panel: { x: 12, y: 330, width: 296, height: 226 },
};
const LYING: RoomSizes = {
  name: NAME,
  page: { width: 844, height: 390 },
  panel: { x: 440, y: 170, width: 392, height: 208 },
};

/** Returns where a thing is seen on the page. */
function seenAt({ room, wall }: RoomView, { x, y, width, height }: Box): Box {
  const scale = room.scale * (wall?.scale ?? 1);
  return {
    x: room.x + room.scale * (wall?.x ?? 0) + x * scale,
    y: room.y + room.scale * (wall?.y ?? 0) + y * scale,
    width: width * scale,
    height: height * scale,
  };
}

const middleOf = ({ x, y, width, height }: Box): { readonly x: number; readonly y: number } => ({
  x: x + width / 2,
  y: y + height / 2,
});

/** Where the middle of something on a wall is in the picture of the room: each wall falls away from the corner by a half. */
function leaning(wall: "leftWall" | "rightWall", box: Box): Box {
  const { x, y } = middleOf(box);
  const fromCorner = wall === "leftWall" ? 350 - x : x;
  const side = wall === "leftWall" ? -1 : 1;
  return {
    x: 195 + side * fromCorner * Math.cos(Math.PI / 6),
    y: 64 + fromCorner / 2 + y,
    width: 0,
    height: 0,
  };
}

describe("the room on its page", () => {
  it("is as wide as a phone, and as high as a tablet", () => {
    expect(placeRoom({ page: { width: 390, height: 844 }, name: NAME })).toMatchObject({
      x: 0,
      scale: 1,
    });
    expect(placeRoom({ page: { width: 800, height: 1000 }, name: NAME }).scale).toBeCloseTo(
      600 / 390,
    );
  });

  it("moves down and shrinks where the name would lie over the calendar", () => {
    const { y, scale } = placeRoom({ page: { width: 320, height: 568 }, name: NAME });
    expect(y + 130 * scale).toBeGreaterThanOrEqual(NAME.y + NAME.height);
    const large = placeRoom({
      page: { width: 320, height: 568 },
      name: { ...NAME, height: 150 },
    });
    expect(large.y + 682 * large.scale).toBeLessThanOrEqual(568);
  });

  it("is larger than it would fit on a lying phone, so that every thing can be tapped", () => {
    expect(placeRoom({ page: { width: 844, height: 390 }, name: NAME }).scale).toBeCloseTo(0.8);
  });
});

describe.each([
  ["a phone", PHONE],
  ["the smallest phone", SMALL],
  ["a lying phone", LYING],
])("on %s", (_name, sizes) => {
  it.each(THINGS)("%s comes near, whole and beside the words", (thing) => {
    const { box, on } = PLACE_OF[thing];
    const view = viewRoom(sizes, thing);
    const seen = seenAt(view, box);
    const isLying = sizes === LYING;
    expect(view.wall?.name).toBe(on === "floor" ? undefined : on);
    expect(seen.x).toBeGreaterThanOrEqual(-1);
    expect(seen.y).toBeGreaterThanOrEqual(-1);
    expect(seen.x + seen.width).toBeLessThanOrEqual((isLying ? 440 : sizes.page.width) + 1);
    expect(seen.y + seen.height).toBeLessThanOrEqual((isLying ? 390 : (sizes.panel?.y ?? 0)) + 1);
  });

  it.each(GIFT_PLACE_NAMES)("what is at %s is seen beside the words", (place) => {
    const { box, onTurnedWall } = spotOf(place);
    const view = viewRoom(sizes, nearSpot(place));
    const { x, y, width, height } = seenAt(view, (view.wall && onTurnedWall) ?? box);
    const isLying = sizes === LYING;
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(-1);
    expect(x + width).toBeLessThanOrEqual((isLying ? 440 : sizes.page.width) + 1);
    expect(y + height).toBeLessThanOrEqual((isLying ? 390 : (sizes.panel?.y ?? 0)) + 1);
  });

  it.each(WALLS)("%s is seen from edge to edge", (wall) => {
    const seen = seenAt(viewRoom(sizes, wall), SEEN_OF_WALL[wall]);
    expect(isWall(wall)).toBe(true);
    expect(seen.x).toBeGreaterThanOrEqual(-1);
    expect(seen.y).toBeGreaterThanOrEqual(-1);
  });
});

describe("the room while its things are arranged", () => {
  const WIDE: RoomSizes = {
    name: NAME,
    page: { width: 1920, height: 700 },
    panel: { x: 768, y: 440, width: 384, height: 248 },
  };
  const sizes = Object.entries({ PHONE, SMALL, LYING, WIDE });

  it.each(sizes)("shows every place for a gift beside the panel: %s", (_, size) => {
    const view = viewRoom(size, "arrange");
    expect(view.wall).toBeUndefined();
    for (const place of GIFT_PLACE_NAMES) {
      const { on, box } = spotOf(place);
      const { x, y } = middleOf(
        on === "floor" ? seenAt(view, box) : seenAt(view, leaning(on, box)),
      );
      const { page, panel } = size;
      const isBesidePanel = panel && (y < panel.y || x < panel.x || x > panel.x + panel.width);
      expect(isBesidePanel, place).toBe(true);
      expect(x > 0 && y > 0 && x < page.width && y < page.height, place).toBe(true);
    }
  });

  it.each(sizes)("and its floor still fills the page: %s", (_, size) => {
    const ground = seenAt(viewRoom(size, "arrange"), PICTURES.ground);
    expect(ground.x).toBeLessThanOrEqual(0);
    expect(ground.x + ground.width).toBeGreaterThanOrEqual(size.page.width);
    expect(ground.y + ground.height).toBeGreaterThanOrEqual(size.page.height);
  });
});
