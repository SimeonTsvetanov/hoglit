// The reader's calendar.
import { describe, expect, it } from "vitest";
import { dayNumberOf, localTimeOf, startOfDay } from "./moment.ts";

const at = (ms: number, utcOffsetMinutes = 0) => ({ at: ms, timeZone: "Here", utcOffsetMinutes });
const DAY = 86_400_000;

describe("the day of a moment", () => {
  it.each([
    ["the first moment of all", 0, 0, "1970-01-01"],
    ["a clock that was never set, west of Greenwich", 0, -300, "1969-12-31"],
    ["the last moment before midnight in Sofia", 1_798_063_199_999, 120, "2026-12-23"],
    ["midnight in Sofia", 1_798_063_200_000, 120, "2026-12-24"],
    ["the same moment in London", 1_798_063_200_000, 0, "2026-12-23"],
    ["half an hour off the full hours, in Kolkata", 1_798_050_600_000, 330, "2026-12-24"],
    ["New Year", 1_798_761_600_000, 0, "2027-01-01"],
    ["the 29th of February", 1_835_395_200_000, 0, "2028-02-29"],
  ])("is right for %s", (_what, ms, offset, day) => {
    expect(localTimeOf(at(ms, offset))).toEqual({
      day,
      timeZone: "Here",
      utcOffsetMinutes: offset,
    });
  });

  it("is right for every day of 200 years, counted one by one", () => {
    let day = 0;
    for (let year = 1970; year < 2170; year += 1) {
      // 2100 is the only year here that can be divided by 4 and has no 29th of February.
      const february = year % 4 === 0 && year !== 2100 ? 29 : 28;
      const months = [31, february, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      for (const [i, length] of months.entries()) {
        for (let date = 1; date <= length; date += 1) {
          const written = [year, i + 1, date].map((part) => String(part).padStart(2, "0"));
          expect(localTimeOf(at(day * DAY)).day).toBe(written.join("-"));
          day += 1;
        }
      }
    }
  });
});

describe("the beginning of a day", () => {
  it.each([0, 120, -300, 330])("belongs to that day, %i minutes from UTC", (offset) => {
    const midnight = startOfDay(20_810, at(0, offset));
    expect(dayNumberOf(at(midnight, offset))).toBe(20_810);
    expect(dayNumberOf(at(midnight - 1, offset))).toBe(20_809);
  });
});
