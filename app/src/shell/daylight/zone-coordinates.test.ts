import { describe, expect, it } from "vitest";
import { coordinatesOf } from "./zone-coordinates.ts";
import table from "./zone-coordinates.json" with { type: "json" };

/** Every zone of the table by its whole name, with the numbers of its city. */
const cities = Object.fromEntries(
  Object.entries(table).flatMap(([part, lines]) =>
    lines.map((line) => {
      const [city = "", ...numbers] = line.split(" ");
      return [`${part}/${city}`, numbers.map(Number)];
    }),
  ),
);

const JANUARY = Date.UTC(2026, 0, 15);
const JULY = Date.UTC(2026, 6, 15);

/** Returns the minutes that the clock of a zone is ahead of UTC at a moment. */
function offsetAt(at: number, timeZone: string): number {
  const format = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" });
  const name = format.formatToParts(at).find(({ type }) => type === "timeZoneName")?.value ?? "";
  const [, sign = "+", hours = "0", minutes = "0"] = /([+-])(\d\d):(\d\d)/.exec(name) ?? [];
  return Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes));
}

describe("coordinatesOf", () => {
  it("finds the city of every zone that a device can be set to", () => {
    // Node and Chromium share this list. A name that is new in it has to get its city.
    const unknown = Intl.supportedValuesOf("timeZone").filter(
      (zone) => !Object.hasOwn(cities, zone),
    );
    expect(
      unknown,
      "Add each zone to zone-coordinates.json: latitude and longitude of its city, in whole degrees.",
    ).toEqual([]);
  });

  it("holds only points on the globe", () => {
    for (const [zone, [latitude = 100, longitude = 200, ...more]] of Object.entries(cities)) {
      expect(Math.abs(latitude), zone).toBeLessThanOrEqual(90);
      expect(Math.abs(longitude), zone).toBeLessThanOrEqual(180);
      expect(more, zone).toEqual([]);
    }
  });

  it("agrees with the clock of the zone about where noon is", () => {
    // Latitude and longitude swapped, or a lost sign of the longitude, would put a city far from the hour that its clock
    // shows. No clock is more than 3.5 hours from the sun.
    for (const timeZone of Object.keys(cities)) {
      const utcOffsetMinutes = offsetAt(JANUARY, timeZone);
      const { longitude } = coordinatesOf({ at: JANUARY, timeZone, utcOffsetMinutes });
      const apart = Math.abs(utcOffsetMinutes / 60 - longitude / 15) % 24;
      expect(Math.min(apart, 24 - apart), timeZone).toBeLessThan(3.5);
    }
  });

  it("agrees with the summer time of the zone about which half of the globe it is on", () => {
    // A lost sign of the latitude would swap summer and winter. Zones without summer time cannot tell.
    const notForTheirSummer = new Set([
      "Africa/Casablanca", // Morocco moves its clocks for Ramadan, which goes through all seasons
      "Africa/El_Aaiun",
      "Antarctica/Troll", // a Norwegian station, with the summer time of Norway
    ]);
    for (const timeZone of Object.keys(cities).filter((zone) => !notForTheirSummer.has(zone))) {
      const later = offsetAt(JULY, timeZone) - offsetAt(JANUARY, timeZone);
      if (later === 0) continue;
      const { latitude } = coordinatesOf({ at: JULY, timeZone, utcOffsetMinutes: 0 });
      expect(Math.sign(latitude), timeZone).toBe(Math.sign(later));
    }
  });

  it("gives an old name of a zone the city of the new one", () => {
    const at = { at: 0, utcOffsetMinutes: 0 };
    for (const [old, name] of [
      ["Asia/Calcutta", "Asia/Kolkata"],
      ["Europe/Kiev", "Europe/Kyiv"],
    ] as const) {
      expect(coordinatesOf({ ...at, timeZone: old })).toEqual(
        coordinatesOf({ ...at, timeZone: name }),
      );
    }
  });

  it.each(["UTC", "Etc/GMT-3", "Nowhere/Atall", "constructor", ""])(
    'puts the zone "%s" on the equator, where its clock shows noon at noon',
    (timeZone) => {
      expect(coordinatesOf({ at: 0, timeZone, utcOffsetMinutes: 180 })).toEqual({
        latitude: 0,
        longitude: 45,
      });
    },
  );
});
