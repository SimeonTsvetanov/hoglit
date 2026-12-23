// The clock and the zone come from the device, so whatever they say, there is an answer.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { daylightAt } from "./daylight-at.ts";

describe("daylightAt", () => {
  it("answers for every moment and zone, also for a clock that was never set", async () => {
    const moments = fc.record({
      at: fc.integer({ min: -8.64e15, max: 8.64e15 }), // all that `Date` can hold
      timeZone: fc.oneof(fc.constantFrom(...Intl.supportedValuesOf("timeZone")), fc.string()),
      utcOffsetMinutes: fc.integer({ min: -720, max: 840 }),
    });
    await fc.assert(
      fc.property(moments, (moment) => {
        const { part, darkness, sun } = daylightAt(moment);
        expect(["day", "sunset", "night"]).toContain(part);
        expect(darkness).toBeGreaterThanOrEqual(0);
        expect(darkness).toBeLessThanOrEqual(1);
        expect(Math.abs(sun.height)).toBeLessThanOrEqual(90);
        expect(Math.abs(sun.sinceNoon)).toBeLessThanOrEqual(180);
      }),
    );
  });
});
