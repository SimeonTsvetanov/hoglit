// The light in the room by where the sun stands, and the age of the moon on nights that are in every calendar.
import { describe, expect, it } from "vitest";
import { daylightAt } from "../../../shell/daylight/index.ts";
import { lightOf, mixColours, moonPhaseAt } from "./room-light.ts";

/** A moment of 2026-12-24 on the clocks of Sofia. */
const inSofia = (hour: number, minute = 0) =>
  lightOf(
    daylightAt({
      at: Date.UTC(2026, 11, 24, hour - 2, minute),
      timeZone: "Europe/Sofia",
      utcOffsetMinutes: 120,
    }),
  );

describe("the light in the room", () => {
  it("is day at 10:15, without a lamp", () => {
    expect(inSofia(10, 15)).toMatchObject({ isSunUp: true, darkness: 0, lamps: 0 });
  });

  it("is night at 22:30, with every lamp on and the moon in the window", () => {
    const { isSunUp, darkness, lamps, sky } = inSofia(22, 30);
    expect({ isSunUp, darkness, lamps }).toEqual({ isSunUp: false, darkness: 1, lamps: 1 });
    expect(sky[0]).toBe("#1c0b22");
  });

  it("lets the sun wander from left to right, always inside the pane", () => {
    const places = [8, 10, 12, 14, 16].map((hour) => inSofia(hour, 10).at);
    expect(places.map(({ x }) => x)).toEqual(places.map(({ x }) => x).toSorted((a, b) => a - b));
    for (const { x, y } of places) {
      expect(x).toBeGreaterThan(105);
      expect(x).toBeLessThan(193);
      expect(y).toBeLessThanOrEqual(176);
    }
  });

  it("mixes colours", () => {
    expect(mixColours("#000000", "#ffffff", 0.5)).toBe("#808080");
  });
});

describe("the age of the moon", () => {
  it.each([
    ["full on 2026-12-24", Date.UTC(2026, 11, 24, 1, 28), 0.5],
    ["new on 2026-08-12, the day of the eclipse", Date.UTC(2026, 7, 12, 17, 37), 1],
  ])("is %s", (_when, at, phase) => {
    const away = Math.abs(moonPhaseAt(at) - phase);
    // The moon is up to 14 hours early or late: half a day is a sixtieth of its month.
    expect(Math.min(away, 1 - away)).toBeLessThan(0.02);
  });
});
