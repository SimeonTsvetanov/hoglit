import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Daylight } from "./daylight-at.ts";
import { followDaylight } from "./follow-daylight.ts";
import { createMadeUpPage } from "./test/made-up-page.ts";

const HOUR = 3_600_000;
/** Midday and night in Sofia. */
const NOON = Date.parse("2026-12-23T12:00+02:00");
const NIGHT = Date.parse("2026-12-23T22:00+02:00");

/** What was told, one word each time. */
let told: string[] = [];
const hear = ({ part }: Daylight): void => void told.push(part);
const sofia = () => ({ at: Date.now(), timeZone: "Europe/Sofia", utcOffsetMinutes: 120 });

/** Opens a page and lets it follow the daylight. */
function follow(state?: "visible" | "hidden") {
  const page = createMadeUpPage(state);
  vi.stubGlobal("document", page.document);
  return { page, stop: followDaylight(hear, sofia) };
}

beforeEach(() => {
  told = [];
  vi.useFakeTimers({ now: NOON });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("followDaylight", () => {
  it("tells the daylight at once, and the evening when it comes", () => {
    follow();
    expect(told).toEqual(["day"]);
    vi.advanceTimersByTime(4 * HOUR);
    expect(told.at(-1)).toBe("day");
    vi.advanceTimersByTime(4 * HOUR);
    expect([...new Set(told)]).toEqual(["day", "sunset", "night"]);
  });

  it("notices within a minute that the clock was moved or the reader has travelled", () => {
    follow();
    vi.setSystemTime(NIGHT);
    vi.advanceTimersByTime(60_000);
    expect(told).toEqual(["day", "night"]);
  });

  it("has no timer while the page is hidden, and tells what is new when it comes back", () => {
    const { page } = follow();
    expect(vi.getTimerCount()).toBe(1);
    page.hide();
    expect(vi.getTimerCount()).toBe(0);
    vi.setSystemTime(NIGHT);
    page.show();
    expect(told).toEqual(["day", "night"]);
    page.show(); // some browsers say it twice
    expect(vi.getTimerCount()).toBe(1);
  });

  it("waits for a page that opens in the background", () => {
    const { page } = follow("hidden");
    expect(told).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    page.show();
    expect(told).toEqual(["day"]);
  });

  it("ends, also for a page that comes back later", () => {
    const { page, stop } = follow();
    stop();
    expect(vi.getTimerCount()).toBe(0);
    page.hide();
    page.show();
    expect(told).toEqual(["day"]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
