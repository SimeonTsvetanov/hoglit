import type { Line } from "@app/engines/dictionary";
import { expect, it } from "vitest";
import { firstMeaning } from "./first-meaning.ts";

const plain = (text: string): Line => [{ text, tone: "plain" }];
const meaning = (...lines: readonly Line[]) => ({ headword: "sea", lines });

it("takes the first words that explain something, without their number", () => {
  const heading: Line = [{ text: "noun", tone: "strong" }];
  expect(firstMeaning([meaning(heading, plain("1. salt water"), plain("2. much"))])).toBe(
    "salt water",
  );
  expect(firstMeaning([meaning(heading), meaning(plain("•  a coast"))])).toBe("a coast");
});

it("leaves out what stands beside the explanation", () => {
  const line: Line = [
    { text: "[siː] ", tone: "quiet" },
    { text: "salt water", tone: "plain" },
  ];
  expect(firstMeaning([meaning(line)])).toBe("salt water");
});

it("cuts a long one at a gap", () => {
  const cut = firstMeaning([meaning(plain("word ".repeat(60)))]);
  expect(cut).toMatch(/word…$/);
  expect(cut?.length).toBeLessThanOrEqual(141);
  expect(firstMeaning([meaning(plain("x".repeat(200)))])).toHaveLength(141);
});

it("has nothing to say without words", () => {
  expect(firstMeaning([])).toBeUndefined();
  expect(firstMeaning([meaning(plain("1. —"))])).toBeUndefined();
});
