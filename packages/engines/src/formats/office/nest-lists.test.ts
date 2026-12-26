import { describe, expect, it } from "vitest";
import type { Content } from "@app/engines/books";
import { type ListLine, nestLists } from "./nest-lists.ts";

const line = (depth: number, type: ListLine["type"], number = 1): ListLine => ({
  depth,
  type,
  number,
  content: [`${String(depth)}${type ?? ""}${String(number)}`],
});
const htmlOf = (nodes: Content): string =>
  nodes
    .map((node) => {
      if (typeof node === "string") return node;
      const start = [node.name, node.attributes].filter((part) => part !== "").join(" ");
      return `<${start}>${htmlOf(node.content)}</${node.name}>`;
    })
    .join("");

describe("the lines of lists", () => {
  it.each([
    ["one list", [line(0, "1"), line(0, "1", 2)], '<ol type="1"><li>011</li><li>012</li></ol>'],
    ["dots", [line(0, undefined), line(0, undefined)], "<ul><li>01</li><li>01</li></ul>"],
    [
      "a deeper list inside the line before it",
      [line(0, "1"), line(1, "a"), line(0, "1", 2)],
      '<ol type="1"><li>011<ol type="a"><li>1a1</li></ol></li><li>012</li></ol>',
    ],
    [
      "a list that begins again as a new one",
      [line(0, "1"), line(0, "1")],
      '<ol type="1"><li>011</li></ol><ol type="1"><li>011</li></ol>',
    ],
    [
      "the number at which it begins",
      [line(0, "i", 4)],
      '<ol type="i" start="4"><li>0i4</li></ol>',
    ],
    ["one that begins deep", [line(3, undefined)], "<ul><li>31</li></ul>"],
  ])("become %s", (_, lines, expected) => {
    expect(htmlOf(nestLists(lines))).toBe(expected);
  });
});
