import { afterEach, describe, expect, it, vi } from "vitest";
import { momentOf, readMoment } from "./moment.ts";

afterEach(() => {
  vi.useRealTimers();
});

describe("readMoment", () => {
  it.each([
    ["Europe/Sofia", "2026-12-23T12:00:00Z", 120],
    ["Europe/Sofia", "2026-06-23T12:00:00Z", 180],
    ["America/New_York", "2026-12-23T12:00:00Z", -300],
  ])("reads the clock of a device in %s at %s", (timeZone, now, utcOffsetMinutes) => {
    vi.stubEnv("TZ", timeZone);
    vi.useFakeTimers({ now: Date.parse(now) });
    expect(readMoment()).toEqual({ at: Date.parse(now), timeZone, utcOffsetMinutes });
  });
});

describe("momentOf", () => {
  it.each([
    ["2026-12-23", 20 * 60 + 15, "2026-12-23T18:15:00Z", 120],
    ["2026-06-23", 0, "2026-06-22T21:00:00Z", 180],
  ])(
    "finds the clock of %s, minute %i, with the summer time of that day",
    (day, minute, at, utc) => {
      vi.stubEnv("TZ", "Europe/Sofia");
      expect(momentOf(day, minute)).toEqual({
        at: Date.parse(at),
        timeZone: "Europe/Sofia",
        utcOffsetMinutes: utc,
      });
    },
  );
});
