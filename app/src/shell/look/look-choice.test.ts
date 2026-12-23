import { describe, expect, it } from "vitest";
import type { Daylight, PartOfDay } from "../daylight/index.ts";
import { DEFAULT_CHOICE, lookFor } from "./look-choice.ts";

const light = (part: PartOfDay): Daylight => ({
  part,
  darkness: 0,
  sun: { height: 0, sinceNoon: 0 },
});

describe("lookFor", () => {
  it.each([
    ["day", "glass"],
    ["sunset", "dusk"],
    ["night", "dusk"],
  ] as const)("shows a reader who has chosen nothing, by %s, %s", (part, look) => {
    expect(lookFor(DEFAULT_CHOICE, light(part))).toBe(look);
  });

  it("keeps a look that the reader has chosen, whatever the light is", () => {
    for (const part of ["day", "sunset", "night"] as const) {
      expect(lookFor("glass", light(part))).toBe("glass");
      expect(lookFor("dusk", light(part))).toBe("dusk");
    }
  });
});
