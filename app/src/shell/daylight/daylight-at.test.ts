// Real evenings and mornings. The times of sunrise and sunset in the comments come from the equations of NOAA's solar
// calculator, computed outside this repository. Ours may be half an hour off, so a row of `day` or `night` keeps that far
// from them, and a row of `sunset` lies in the dusk that follows.
import type { Moment } from "@app/core/sessions";
import { describe, expect, it } from "vitest";
import { daylightAt, type PartOfDay } from "./daylight-at.ts";

/** Reads `2026-06-21T20:15+03:00`: a day, the clock on the wall, and how far that clock is from UTC. */
function momentOf(text: string, timeZone: string): Moment {
  const [, sign, hours, minutes] = /([+-])(\d\d):(\d\d)$/.exec(text) ?? [];
  const offset = Number(hours) * 60 + Number(minutes);
  return { at: Date.parse(text), timeZone, utcOffsetMinutes: sign === "-" ? -offset : offset };
}

const partAt = (text: string, timeZone: string): PartOfDay =>
  daylightAt(momentOf(text, timeZone)).part;

describe("daylightAt", () => {
  it.each<readonly [zone: string, moment: string, part: PartOfDay]>([
    // The longest day in Sofia: 5:48 to 21:08.
    ["Europe/Sofia", "2026-06-21T04:45+03:00", "night"],
    ["Europe/Sofia", "2026-06-21T06:30+03:00", "day"],
    ["Europe/Sofia", "2026-06-21T20:15+03:00", "day"],
    ["Europe/Sofia", "2026-06-21T21:10+03:00", "sunset"],
    ["Europe/Sofia", "2026-06-21T22:30+03:00", "night"],
    // The shortest: 7:53 to 16:55. The same hours give another answer.
    ["Europe/Sofia", "2026-12-21T06:30+02:00", "night"],
    ["Europe/Sofia", "2026-12-21T08:45+02:00", "day"],
    ["Europe/Sofia", "2026-12-21T17:00+02:00", "sunset"],
    ["Europe/Sofia", "2026-12-21T20:15+02:00", "night"],
    // The clocks go back in the night to 25 October. Sunset 18:33 on one day, 17:32 on the next.
    ["Europe/Sofia", "2026-10-24T17:45+03:00", "day"],
    ["Europe/Sofia", "2026-10-25T17:45+02:00", "sunset"],
    // South of the equator December is summer: Sydney 5:40 to 20:05, and in June 6:59 to 16:53.
    ["Australia/Sydney", "2026-12-21T19:15+11:00", "day"],
    ["Australia/Sydney", "2026-06-21T19:15+10:00", "night"],
    // West of Greenwich, and a zone that is half an hour from its neighbours: New York 16:31, Kolkata 16:57.
    ["America/New_York", "2026-12-21T15:30-05:00", "day"],
    ["America/New_York", "2026-12-21T18:00-05:00", "night"],
    ["Asia/Kolkata", "2026-12-21T16:00+05:30", "day"],
    ["Asia/Kolkata", "2026-12-21T18:15+05:30", "night"],
    // A clock far from the sun: Madrid lies west of Greenwich and has the time of Berlin. Sunset 21:48.
    ["Europe/Madrid", "2026-06-21T21:00+02:00", "day"],
    // Just before and after midnight in UTC, which is afternoon in Auckland and noon in Fiji.
    ["Pacific/Auckland", "2026-12-21T12:59+13:00", "day"],
    ["Pacific/Fiji", "2026-12-21T12:01+12:00", "day"],
  ])("in %s at %s it is %s", (zone, moment, part) => {
    expect(partAt(moment, zone)).toBe(part);
  });

  it.each<
    readonly [limit: string, before: string, part: PartOfDay, after: string, next: PartOfDay]
  >([
    // These rows hold the limits that we have chosen, not the times of NOAA: at them the look changes.
    ["the day begins when the sun rises", "05:50", "night", "06:00", "day"],
    ["the sunset begins with the sun 3 degrees high", "20:40", "day", "20:45", "sunset"],
    ["the night begins with the sun 6 degrees below", "21:40", "sunset", "21:45", "night"],
  ])("%s: at %s it is still %s, at %s %s", (_limit, before, part, after, next) => {
    const sofiaAt = (clock: string) => partAt(`2026-06-21T${clock}+03:00`, "Europe/Sofia");
    expect(sofiaAt(before)).toBe(part);
    expect(sofiaAt(after)).toBe(next);
  });

  it.each<readonly [zone: string, day: string, offset: string, parts: readonly PartOfDay[]]>([
    // The sun stays up all night: 11 degrees high at its lowest, and only 1 degree, where it is always near the horizon.
    ["Arctic/Longyearbyen", "2026-06-21", "+02:00", ["day"]],
    ["Arctic/Longyearbyen", "2026-04-25", "+02:00", ["day"]],
    ["America/Inuvik", "2026-06-21", "-06:00", ["day"]],
    // Near the south pole that is in December.
    ["Antarctica/Davis", "2026-12-21", "+07:00", ["day"]],
    // It never rises. In the first place it is dark at noon too, in the second there is a twilight.
    ["Arctic/Longyearbyen", "2026-12-21", "+01:00", ["night"]],
    ["America/Inuvik", "2026-12-21", "-07:00", ["night", "sunset"]],
  ])("in %s on %s (UTC%s), when the sun does not cross the horizon, it is only %j", (...row) => {
    const [zone, day, offset, parts] = row;
    const hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
    const partsThen = new Set(hours.map((hour) => partAt(`${day}T${hour}:00${offset}`, zone)));
    expect(partsThen).toEqual(new Set(parts));
  });

  it("says day at 10:15 and night at 22:30 in Sofia, on every day of the year (AC-48)", () => {
    // Both clocks on every day, which is stricter than the year really is: an hour either way changes nothing.
    const days = Array.from({ length: 365 }, (_, day) => Date.UTC(2026, 0, 1 + day));
    const partsAt = (hours: number, minutes: number, utcOffsetMinutes: number) =>
      new Set(
        days.map((day) => {
          const at = day + (hours * 60 + minutes - utcOffsetMinutes) * 60_000;
          return daylightAt({ at, timeZone: "Europe/Sofia", utcOffsetMinutes }).part;
        }),
      );
    for (const offset of [120, 180]) {
      expect(partsAt(10, 15, offset)).toEqual(new Set(["day"]));
      expect(partsAt(22, 30, offset)).toEqual(new Set(["night"]));
    }
  });

  it("gets dark while the sun sets, and light before it rises", () => {
    const darknessAt = (clock: string) =>
      daylightAt(momentOf(`2026-03-20T${clock}+02:00`, "Europe/Sofia")).darkness;
    expect(darknessAt("12:00")).toBe(0);
    expect(darknessAt("18:45")).toBeGreaterThan(0.1);
    expect(darknessAt("18:45")).toBeLessThan(0.9);
    expect(darknessAt("22:00")).toBe(1);
    expect(darknessAt("06:15")).toBeLessThan(1);
  });

  it("shows where the sun is: in the east before noon, as high as the place and the season allow", () => {
    const sunAtClock = (clock: string) =>
      daylightAt(momentOf(`2026-06-21T${clock}+03:00`, "Europe/Sofia")).sun;
    expect(sunAtClock("09:00").sinceNoon).toBeLessThan(0);
    expect(sunAtClock("17:00").sinceNoon).toBeGreaterThan(0);
    // 90 degrees less the latitude of Sofia, 43, and the 23.44 of midsummer more. The sun is highest at about 13:28.
    expect(sunAtClock("13:28").height).toBeCloseTo(90 - 43 + 23.44, 1);
  });

  it("takes a zone without a city for one on the equator", () => {
    expect(partAt("2026-06-21T17:00+00:00", "UTC")).toBe("day");
    expect(partAt("2026-06-21T19:00+00:00", "UTC")).toBe("night");
    expect(partAt("2026-06-21T17:00-08:00", "Etc/GMT+8")).toBe("day");
    expect(partAt("2026-06-21T19:00-08:00", "Etc/GMT+8")).toBe("night");
  });
});
