import { expect, it } from "vitest";
import { writeAge } from "./write-age.ts";

const DAY = 24 * 60 * 60 * 1_000;

it.each([
  [1, "1 day", "1 ден"],
  [6.9, "6 days", "6 дни"],
  [21, "3 weeks", "3 седмици"],
  [31, "1 month", "1 месец"],
  [800, "2 years", "2 години"],
])("%s days are %s", (days, english, bulgarian) => {
  const write = (language: "en" | "bg"): string | undefined =>
    writeAge(0, days * DAY, language)?.replaceAll(/\s/g, " ");
  expect(write("en")).toBe(english);
  expect(write("bg")).toBe(bulgarian);
});

it("says nothing of less than a day, or of a clock that was put back", () => {
  expect(writeAge(0, DAY / 2, "en")).toBeUndefined();
  expect(writeAge(DAY, 0, "en")).toBeUndefined();
});
