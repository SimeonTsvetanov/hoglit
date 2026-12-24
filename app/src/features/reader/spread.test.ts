import { describe, expect, it } from "vitest";
import { placeText } from "./spread.ts";

const open = (left: number, between: number, right: number, hasHinge = between > 0) => ({
  left,
  between,
  right,
  hasHinge,
});

describe("placeText", () => {
  it.each([
    ["a phone, whatever is chosen", undefined, 2, [1, 0, 0, 0]],
    ["an upright tablet: one text in the middle", open(410, 0, 410), undefined, [1, 0, 0, 0]],
    ["an upright tablet, two chosen", open(410, 0, 410), 2, [2, 0, 0, 0]],
    ["a lying tablet", open(480, 0, 480), undefined, [2, 0, 0, 0]],
    ["a lying tablet, one chosen", open(640, 0, 640), 1, [1, 0, 0, 0]],
    ["an open Fold: the middle lies on the hinge", open(410, 20, 411), undefined, [2, 20, 0, 1]],
    ["a crease that is no pixel wide", open(400, 0, 400, true), undefined, [2, 0, 0, 0]],
    ["a hinge, one chosen: beside it", open(410, 20, 411), 1, [1, 0, 430, 0]],
  ] as const)("%s", (_, spread, chosen, [count, gap, before, after]) => {
    expect(placeText(spread, chosen)).toEqual({ columns: { count, gap }, before, after });
  });
});
