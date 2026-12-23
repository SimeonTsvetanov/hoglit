import { afterEach, describe, expect, it, vi } from "vitest";
import { readMoment } from "./moment.ts";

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
