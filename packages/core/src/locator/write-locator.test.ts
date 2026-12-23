// What is written down about a place.
import { writeLocator } from "@app/core/locator";
import { COUNTING_RULE } from "@app/core/text";
import { readText } from "@app/samples";
import { describe, expect, it } from "vitest";
import { PLACE } from "./records.ts";

describe("writeLocator", () => {
  it("writes the chapter, the count and its rule, the words on both sides and the share", () => {
    const text = readText("alice-1");
    const offset = text.indexOf("In another moment");
    expect(writeLocator(text, { chapter: 1, offset })).toEqual({
      chapter: 1,
      charactersBefore: offset,
      countingRule: COUNTING_RULE,
      around: {
        before: text.slice(offset - 40, offset),
        after: text.slice(offset, offset + 60),
      },
      progress: offset / text.length,
    });
  });

  it.each([
    ["the beginning", "abcd", 0, { before: "", after: "abcd" }, 0],
    [
      "any letter, not only the first of a sentence",
      "abcd",
      1,
      { before: "a", after: "bcd" },
      0.25,
    ],
    ["the end", "abcd", 4, { before: "abcd", after: "" }, 1],
    ["a chapter without text, such as a picture", "", 0, { before: "", after: "" }, 0],
  ])("can write %s", (_what, text, offset, around, progress) => {
    expect(writeLocator(text, { chapter: 0, offset })).toMatchObject({
      charactersBefore: offset,
      around,
      progress,
    });
  });

  it("writes the same with and without soft hyphens", () => {
    const plain = writeLocator("таралеж спи", { chapter: 0, offset: 8 });
    expect(writeLocator("та\u00adра\u00adлеж\u00ad спи", { chapter: 0, offset: 11 })).toEqual(
      plain,
    );
  });

  // Each hedgehog is two characters. The letter among them moves every cut by one, into the middle of one.
  it.each([
    ["at the place", `a${"🦔".repeat(80)}`, 82, "🦔".repeat(20), "🦔".repeat(30)],
    ["in front", `${"🦔".repeat(30)}b🦔`, 61, `${"🦔".repeat(20)}b`, "🦔"],
    ["behind", `🦔b${"🦔".repeat(80)}`, 2, "🦔", `b${"🦔".repeat(29)}`],
  ])("cuts no emoji in two %s", (_where, text, offset, before, after) => {
    expect(writeLocator(text, { chapter: 0, offset }).around).toEqual({ before, after });
  });

  it("writes what the kind `place` can store", () => {
    const locator = writeLocator("🦔".repeat(99), { chapter: 0, offset: 99 });
    expect(PLACE.check({ id: "e", version: PLACE.version, locator, movedAt: 0 }).ok).toBe(true);
  });

  it.each([-1, 5, 1.5, Number.NaN])("refuses the offset %d in a text of four letters", (offset) => {
    expect(() => writeLocator("abcd", { chapter: 7, offset })).toThrow(
      `The offset ${String(offset)} is not in the text of chapter 7, which has 4 characters. Measure it in the same text`,
    );
  });
});
