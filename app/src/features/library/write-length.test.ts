import { expect, it } from "vitest";
import { writeLength } from "./write-length.ts";

it.each([
  [12_000, "3 hr 20 min", "3 ч 20 мин"],
  [7_200, "2 hr", "2 ч"],
  [7_195, "2 hr", "2 ч"],
  [90, "2 min", "2 мин"],
  [3, "1 min", "1 мин"],
])("%s seconds are %s", (seconds, english, bulgarian) => {
  const write = (language: "en" | "bg"): string =>
    writeLength(seconds, language).replaceAll(/\s/g, " ");
  expect(write("en")).toBe(english);
  expect(write("bg")).toBe(bulgarian);
});
