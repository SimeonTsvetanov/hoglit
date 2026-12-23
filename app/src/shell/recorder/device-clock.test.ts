import { afterEach, describe, expect, it, vi } from "vitest";
import { readClock } from "./device-clock.ts";

afterEach(() => {
  vi.useRealTimers();
});

describe("the clock of the device", () => {
  it.each([
    ["Europe/Sofia", "2026-12-23T18:00:00Z", 120],
    ["Europe/Sofia", "2026-07-23T18:00:00Z", 180],
    ["America/New_York", "2026-12-23T18:00:00Z", -300],
    ["Australia/Adelaide", "2026-12-23T18:00:00Z", 630],
    ["UTC", "2026-12-23T18:00:00Z", 0],
  ])("in %s at %s is %i minutes from UTC", (timeZone, time, utcOffsetMinutes) => {
    vi.stubEnv("TZ", timeZone);
    vi.useFakeTimers({ now: new Date(time) });
    expect(readClock()).toEqual({ at: Date.parse(time), timeZone, utcOffsetMinutes });
  });
});

it("a moment that has no fake clock is now", () => {
  expect(Math.abs(readClock().at - Date.now())).toBeLessThan(1_000);
});
