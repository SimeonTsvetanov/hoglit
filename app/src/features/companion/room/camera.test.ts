// Where the room and what is near lie on the page: always inside what the words leave free.
import { describe, expect, it } from "vitest";
import { placeRoom, type RoomSizes, type RoomView, viewRoom } from "./camera.ts";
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

describe("the room on its page", () => {
  it("is as wide as a phone, and leaves the sea around it on a tablet", () => {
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

  it.each(WALLS)("%s is seen from edge to edge", (wall) => {
    const seen = seenAt(viewRoom(sizes, wall), SEEN_OF_WALL[wall]);
    expect(isWall(wall)).toBe(true);
    expect(seen.x).toBeGreaterThanOrEqual(-1);
    expect(seen.y).toBeGreaterThanOrEqual(-1);
  });
});
