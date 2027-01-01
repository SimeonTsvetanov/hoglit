import { describe, expect, it } from "vitest";
import { planDays, type ReaderNow } from "./plan-days.ts";

const AT_EIGHT = { isOn: true, minute: 20 * 60 };
const SATURDAY_NOON: ReaderNow = {
  today: "2027-01-02",
  minute: 12 * 60,
  minutesRead: 0,
  goal: 30,
};
const momentsOf = (now: Partial<ReaderNow>): readonly string[] =>
  planDays(AT_EIGHT, { ...SATURDAY_NOON, ...now }).map(({ at }) => at);

describe("the days on which the phone reminds", () => {
  it("come every day of a week, then once a week, and end after four", () => {
    expect(momentsOf({})).toEqual([
      "2027-01-02T20:00",
      "2027-01-03T20:00",
      "2027-01-04T20:00",
      "2027-01-05T20:00",
      "2027-01-06T20:00",
      "2027-01-07T20:00",
      "2027-01-08T20:00",
      "2027-01-15T20:00",
      "2027-01-22T20:00",
      "2027-01-29T20:00",
    ]);
  });

  it("leave out today when its goal is reached or its hour is over", () => {
    expect(momentsOf({ minutesRead: 30 })[0]).toBe("2027-01-03T20:00");
    expect(momentsOf({ minute: 20 * 60 })[0]).toBe("2027-01-03T20:00");
    expect(momentsOf({ minutesRead: 29, minute: 20 * 60 - 1 })[0]).toBe("2027-01-02T20:00");
  });

  it("know what each is about", () => {
    const occasions = planDays(AT_EIGHT, { ...SATURDAY_NOON, minutesRead: 10 }).map(
      ({ occasion }) => occasion,
    );
    expect(occasions[0]).toBe("almost");
    expect(occasions[1]).toBe("daily");
    expect(occasions.slice(-3)).toEqual(["weekly", "weekly", "last"]);
  });

  it("are none when the reader wants none", () => {
    expect(planDays({ ...AT_EIGHT, isOn: false }, SATURDAY_NOON)).toEqual([]);
  });

  it("write an early hour with its zeros", () => {
    expect(planDays({ isOn: true, minute: 8 * 60 + 5 }, SATURDAY_NOON)[0]?.at).toBe(
      "2027-01-03T08:05",
    );
  });
});
