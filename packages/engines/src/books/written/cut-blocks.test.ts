import { expect, it } from "vitest";
import { makeElement } from "../markup/markup.ts";
import { cutBlocks } from "./cut-blocks.ts";
import type { Content } from "./written-text.ts";

const title = (level: number): Content[number] => makeElement(`h${String(level)}`, {}, ["t"]);
const text = (length = 10): Content[number] => makeElement("p", {}, ["a".repeat(length)]);
/** Returns what the chapters begin with and how many blocks each has. */
const shapeOf = (blocks: Content): readonly string[] =>
  cutBlocks(blocks).map(([first, ...others]) => {
    const name = typeof first === "object" ? first.name : "";
    return `${name}+${String(others.length)}`;
  });

it.each([
  ["a text without a title is one chapter", [text(), text()], ["p+1"]],
  ["nothing is one empty chapter", [], ["+0"]],
  [
    "the title of the book is no chapter",
    [title(1), title(2), text(), title(2), text()],
    ["h1+2", "h2+1"],
  ],
  ["what stands before the first title is one", [text(), title(2), text()], ["p+0", "h2+1"]],
  [
    "smaller titles stay in their chapter",
    [title(2), title(3), text(), title(2), text()],
    ["h2+2", "h2+1"],
  ],
  [
    "a long chapter is cut at smaller titles",
    [title(2), title(3), text(60_000), title(3), text(60_000), title(2), text()],
    ["h2+2", "h3+1", "h2+1"],
  ],
  [
    "a long text without titles is cut between paragraphs",
    [text(60_000), text(60_000), text(30_000)],
    ["p+0", "p+1"],
  ],
  ["a title at the end is not lost", [title(2), text(), title(2)], ["h2+1", "h2+0"]],
])("%s", (_, blocks, shape) => {
  expect(shapeOf(blocks)).toEqual(shape);
});
