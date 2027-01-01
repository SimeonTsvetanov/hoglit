// Numbers as a reader says them, in both languages.
import { describe, expect, it } from "vitest";
import { writeClock, writeDays, writeHour, writeSeconds } from "./write-amount.ts";

/** Different versions of the same tables put another kind of space between a number and its unit. */
const plain = (text: string): string => text.replaceAll(/\s/g, " ");

describe("an amount in words", () => {
  it.each([
    [59, "0 min", "0 мин"],
    [35 * 60 + 59, "35 min", "35 мин"],
    [2 * 3_600, "2 hr", "2 ч"],
    [2 * 3_600 + 600, "2 hr 10 min", "2 ч 10 мин"],
    [123 * 3_600 + 600, "123 hr", "123 ч"],
  ])("writes %i seconds", (seconds, en, bg) => {
    expect(plain(writeSeconds(seconds, "en"))).toBe(en);
    expect(plain(writeSeconds(seconds, "bg"))).toBe(bg);
  });

  it.each([
    [1, "1 day", "1 ден"],
    [21, "21 days", "21 дни"],
  ])("writes %i days", (days, en, bg) => {
    expect(plain(writeDays(days, "en"))).toBe(en);
    expect(plain(writeDays(days, "bg"))).toBe(bg);
  });

  it("writes an hour as the language does", () => {
    expect(plain(writeHour(21, "en"))).toBe("9 PM");
    expect(plain(writeHour(21, "bg"))).toBe("21 ч.");
    expect(plain(writeClock(20 * 60 + 15, "en"))).toBe("8:15 PM");
    expect(writeClock(20 * 60 + 15, "bg")).toBe("20:15");
  });
});
