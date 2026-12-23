import { describe, expect, it } from "vitest";
import { createDoubleTapGuard, type Tap } from "./double-tap.ts";

const FIRST: Tap = { at: 1_000, x: 200, y: 700, met: "main.first-run" };

/** Gives these taps to a new guard and returns which of them it stops. Each says how it differs from the first one. */
const stopped = (...taps: readonly Partial<Tap>[]): readonly boolean[] =>
  taps.map((tap) => ({ ...FIRST, ...tap })).map(createDoubleTapGuard());

describe("the second of two taps", () => {
  it.each<[string, Partial<Tap>, boolean]>([
    [
      "on the screen that has come under the finger is stopped",
      { at: 1_150, met: "main.shelf" },
      true,
    ],
    [
      "also when the finger has moved a little",
      { at: 1_499, x: 225, y: 730, met: "main.shelf" },
      true,
    ],
    ["also when nothing is left under it", { at: 1_150, met: null }, true],
    ["on the same screen counts: two steps of a counter are two", { at: 1_150 }, false],
    [
      "after a pause counts: the reader has seen the new screen",
      { at: 1_500, met: "main.shelf" },
      false,
    ],
    [
      "on another place counts: it means another button",
      { at: 1_150, y: 744, met: "main.shelf" },
      false,
    ],
    ["also beside it, in the same row", { at: 1_150, x: 244, met: "main.shelf" }, false],
  ])("%s", (_, second, isStopped) => {
    expect(stopped({}, second)).toEqual([false, isStopped]);
  });
});

it("the third of three quick taps is stopped as well, and the next one after a pause is not", () => {
  const met = "main.shelf";
  expect(stopped({}, { at: 1_300, met }, { at: 1_600, met }, { at: 2_100, met })).toEqual([
    false,
    true,
    true,
    false,
  ]);
});
