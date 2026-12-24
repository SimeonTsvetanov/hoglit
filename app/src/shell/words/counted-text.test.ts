import type { AppLanguage } from "@app/core/contracts";
import { expect, expectTypeOf, it } from "vitest";
import { type CountedKey, formAfter, writeCount, writePercent } from "./counted-text.ts";

const MINUTES = {
  en: { one: "{count} minute", other: "{count} minutes" },
  bg: { one: "{count} минута", other: "{count} минути" },
} as const satisfies Record<AppLanguage, unknown>;

it.each([
  ["en", 0, "0 minutes"],
  ["en", 1, "1 minute"],
  ["en", 2, "2 minutes"],
  ["en", 5, "5 minutes"],
  ["en", 21, "21 minutes"],
  ["bg", 0, "0 минути"],
  ["bg", 1, "1 минута"],
  ["bg", 2, "2 минути"],
  ["bg", 5, "5 минути"],
  ["bg", 21, "21 минути"],
] as const)("says in %s after %i: %s", (language, count, expected) => {
  const text = MINUTES[language][formAfter(language, count)];
  expect(writeCount(language, text, count)).toBe(expected);
});

it("writes per cent in both languages", () => {
  expect(writePercent("en", 34)).toBe("34%");
  expect(writePercent("bg", 100)).toMatch(/^100\s?%$/);
});

it("knows a word by its forms, and none that lacks one", () => {
  expectTypeOf<CountedKey<"min.one" | "min.other" | "title">>().toEqualTypeOf<"min">();
  expectTypeOf<CountedKey<"min.other" | "title">>().toEqualTypeOf<never>();
});
