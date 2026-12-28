// Nobody ever sees the edge of what is drawn, and a phone does not draw much more than it shows.
import { describe, expect, it } from "vitest";
import { type Placing, type RoomSizes, viewCabin, viewRoom } from "./camera.ts";
import { cutTo, drawnPart } from "./drawn-part.ts";
import { placesIn } from "./gift-places.ts";
import { type NearPlace, nearSpot } from "./near-place.ts";
import { type Box, THINGS } from "./places.ts";

const NAME = { x: 12, y: 12, width: 200, height: 90 };
type Page = readonly [width: number, height: number];
const PAGES = [
  [320, 480],
  [320, 568],
  [390, 844],
  [820, 1180],
  [844, 390],
  [1280, 800],
  [2560, 1080],
] satisfies readonly Page[];
const NEAR: readonly NearPlace[] = [...THINGS, ...placesIn("home").map(nearSpot)];
const IN_CABIN: readonly NearPlace[] = ["fixture", ...placesIn("galley").map(nearSpot)];

const sizesOf = ([width, height]: Page, words: number): RoomSizes => ({
  page: { width, height },
  name: NAME,
  panel: words === 0 ? undefined : { x: 0, y: height * (1 - words), width, height: height * words },
});

/** By how much the page shows more than the part holds, in the units of the picture. */
function beyond(part: Box, { page }: RoomSizes, { x, y, scale }: Placing): number {
  return Math.max(
    part.x + x / scale,
    part.y + y / scale,
    (page.width - x) / scale - part.x - part.width,
    (page.height - y) / scale - part.y - part.height,
  );
}

describe.each(PAGES)("the drawn part on a page of %i by %i", (...page: Page) => {
  const rest = drawnPart(sizesOf(page, 0).page, viewRoom(sizesOf(page, 0), undefined).room);

  it("holds everything that comes near", () => {
    for (const words of [0, 0.25, 0.4, 0.55]) {
      const sizes = sizesOf(page, words);
      const rooms = [
        ...NEAR.map((near) => viewRoom(sizes, near).room),
        ...IN_CABIN.map((near) => viewCabin(sizes, near).room),
      ];
      for (const room of rooms) {
        expect(beyond(drawnPart(sizes.page, room, rest), sizes, room)).toBeLessThanOrEqual(0);
      }
    }
  });

  it("grows for the whole room while it is arranged, and stays so on the way back", () => {
    const sizes = sizesOf(page, 0.4);
    const { room } = viewRoom(sizes, "arrange");
    const arranged = drawnPart(sizes.page, room, rest);
    expect(beyond(arranged, sizes, room)).toBeLessThan(0);
    const back = viewRoom(sizesOf(page, 0), undefined).room;
    expect(drawnPart(sizes.page, back, arranged)).toEqual(arranged);
  });

  it("is no more than three pages", () => {
    const { scale } = viewRoom(sizesOf(page, 0), undefined).room;
    expect((rest.width * rest.height * scale ** 2) / (page[0] * page[1])).toBeLessThan(3);
  });
});

it("is written from the edges of the picture inwards", () => {
  expect(cutTo({ x: -100, y: 10, width: 600, height: 800 })).toBe(
    "inset(10.0px -110.0px 34.0px -100.0px)",
  );
});
