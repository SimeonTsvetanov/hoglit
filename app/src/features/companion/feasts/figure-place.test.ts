import { expect, it } from "vitest";
import { middleOf } from "./figure-place.ts";

it.each([
  ["phone", 393, 851],
  ["small phone", 320, 568],
  ["open Fold", 884, 1104],
  ["laptop", 1280, 800],
  ["phone on its side", 851, 393],
])("stands in the middle of a %s, with room for the gift above and the words below", (_, w, h) => {
  const { left, top, width, height } = middleOf({ width: w, height: h });
  expect(left + width / 2).toBeCloseTo(w / 2);
  expect(top).toBeGreaterThan(height);
  expect(h - top - height).toBeGreaterThan(h * 0.2);
});
