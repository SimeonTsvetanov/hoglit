// The way to what is near and back.
import { describe, expect, it } from "vitest";
import { comeNear, nearSpot, spotIn, wallFor } from "./near-place.ts";

describe("what is near", () => {
  it("tells a place for gifts from a thing of the same name", () => {
    expect(spotIn(nearSpot("desk"))).toBe("desk");
    expect([spotIn("desk"), spotIn("arrange"), spotIn(undefined)]).toEqual(
      Array(3).fill(undefined),
    );
  });

  it("turns the wall on which it is, also for what stands on the bookcase", () => {
    expect(wallFor(nearSpot("right-wall-1"))).toBe("rightWall");
    expect(wallFor(nearSpot("bookcase-1"))).toBe("leftWall");
    expect(wallFor("calendar")).toBe("leftWall");
    expect([wallFor(nearSpot("floor")), wallFor("bed"), wallFor("arrange")]).toEqual(
      Array(3).fill(undefined),
    );
  });

  it("goes back to the wall before which the reader stood, and else into the room", () => {
    const medal = nearSpot("right-wall-1");
    expect(comeNear([], medal)).toEqual([medal]);
    expect(comeNear(["rightWall"], medal)).toEqual(["rightWall", medal]);
    expect(comeNear(["rightWall", medal], "clock")).toEqual(["rightWall", "clock"]);
    expect(comeNear(["rightWall", medal], "arrange")).toEqual(["rightWall", "arrange"]);
    expect(comeNear(["rightWall", "arrange"], nearSpot("shelf-1"))).toEqual([
      "leftWall",
      nearSpot("shelf-1"),
    ]);
    expect(comeNear(["rightWall", "arrange"], nearSpot("floor"))).toEqual([nearSpot("floor")]);
  });
});
