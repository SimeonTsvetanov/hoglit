import { expect, it } from "vitest";
import { titleLines } from "./title-lines.ts";

it.each([
  ["Под игото", ["Под игото"]],
  ["The Gift of the Magi", ["The Gift", "of the", "Magi"]],
  ["Alice's Adventures in Wonderland", ["Alice's", "Adventur…", "in…"]],
  ["", []],
])("divides %j", (title, lines) => {
  expect(titleLines(title)).toEqual(lines);
});
