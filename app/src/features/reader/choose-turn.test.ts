import { describe, expect, it } from "vitest";
import { chooseTurn } from "./choose-turn.ts";

describe("a tap on the page", () => {
  it.each([
    [0, "back"],
    [0.1, "back"],
    [0.2499, "back"],
    [0.25, undefined],
    [0.5, undefined],
    [0.6249, undefined],
    [0.625, "forward"],
    [0.8, "forward"],
    [1, "forward"],
  ])("at %d of its width means %s", (across, way) => {
    expect(chooseTurn(across)).toBe(way);
  });
});
