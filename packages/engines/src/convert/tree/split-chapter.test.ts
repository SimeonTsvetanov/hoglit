// A long chapter in parts that a small reader can hold.
import { expect, it } from "vitest";
import { type BookElement, element, elementsOf, textIn } from "./node.ts";
import { splitChapter } from "./split-chapter.ts";

const paragraph = (number: number): BookElement =>
  element("p", [`${String(number)} `.repeat(20)], new Map([["id", `p${String(number)}`]]));
const chapter = element("body", [
  element(
    "div",
    Array.from({ length: 30 }, (_, number) => paragraph(number)),
    new Map([["id", "d"]]),
  ),
]);

it("cuts between two paragraphs, loses no letter and gives no id twice", () => {
  const parts = splitChapter(chapter, 500);
  expect(parts.length).toBeGreaterThan(3);
  expect(parts.map(textIn).join("")).toBe(textIn(chapter));
  const ids = parts.flatMap((part) =>
    [...elementsOf(part)].flatMap(({ attributes }) => attributes.get("id") ?? []),
  );
  expect(new Set(ids).size).toBe(ids.length);
});

it("leaves a short chapter and a long table as they are", () => {
  expect(splitChapter(chapter)).toEqual([chapter]);
  const table = element("body", [element("table", [element("tr", ["x".repeat(900)])])]);
  expect(splitChapter(table, 500)).toHaveLength(1);
});
