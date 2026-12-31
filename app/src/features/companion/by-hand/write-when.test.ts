import { expect, it } from "vitest";
import { writeClock, writeSpan } from "./write-when.ts";

// Some versions of the word lists of the browsers have narrow spaces.
const plain = (text: string): string => text.replaceAll(/\s/g, " ");

it("writes one time without the unit", () => {
  expect(writeClock(20 * 60 + 15, "bg")).toBe("20:15");
  expect(plain(writeClock(20 * 60 + 15, "en"))).toBe("8:15 PM");
});

it.each([
  ["bg", 20 * 60 + 15, 30, "20:15 – 20:45"],
  ["en", 20 * 60 + 15, 30, "8:15 – 8:45 PM"],
  ["bg", 23 * 60 + 45, 30, "23:45 – 0:15"],
  ["en", 23 * 60 + 45, 30, "11:45 PM – 12:15 AM"],
  ["bg", 20 * 60, 240, "20:00 – 0:00"],
] as const)("writes a span without a date, also over midnight: %s %i + %i", (...given) => {
  const [language, minute, minutes, text] = given;
  expect(plain(writeSpan(minute, minutes, language))).toBe(text);
});
