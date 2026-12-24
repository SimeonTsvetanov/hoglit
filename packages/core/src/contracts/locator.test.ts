// How a place in a text is stored: what each field may hold, and that a refusal names the field.
import type { Locator } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { GOOD_PLACE, PLACE } from "./test/stored-samples.ts";
import { assertRefused, findMistakes, listWrongValues, putInto } from "./test/wrong-values.ts";

// `satisfies` makes the tables complete: a new field without a wrong value does not compile.
const WRONG_VALUES = listWrongValues(
  {
    chapter: [undefined, -1, 1.5, "3"],
    charactersBefore: [undefined, -1, 0.5, Number.NaN],
    countingRule: [undefined, 0, 1.5],
    around: [undefined, "down went Alice", null],
    progress: [undefined, -0.01, 1.01, "half", Number.NaN],
    secondsBefore: [-1, 0.5, "7", null],
  } satisfies Record<keyof Locator, readonly unknown[]>,
  "locator.",
);
const WRONG_WORDS = listWrongValues(
  {
    before: [undefined, 7, "x".repeat(201)],
    // 101 emoji are 202 characters, because a character is a UTF-16 unit.
    after: [undefined, null, "🦔".repeat(101)],
  } satisfies Record<keyof Locator["around"], readonly unknown[]>,
  "locator.around.",
);

describe("a stored place", () => {
  it("is good as the sample shows it", () => {
    expect(findMistakes(PLACE, GOOD_PLACE)).toEqual([]);
  });

  it.each([...WRONG_VALUES, ...WRONG_WORDS])(
    "is refused with a sentence that names %s when it holds %j",
    (path, value) => {
      assertRefused(PLACE, putInto(GOOD_PLACE, path, value), path);
    },
  );

  it.each([
    ["the beginning of a book", { chapter: 0, charactersBefore: 0, progress: 0 }],
    ["the end of a chapter", { progress: 1 }],
    ["a chapter that is only a picture", { around: { before: "", after: "" } }],
    [
      "the longest words around it",
      { around: { before: "ж".repeat(200), after: "🦔".repeat(100) } },
    ],
  ])("can be %s", (_what, fields) => {
    const locator = { ...GOOD_PLACE.locator, ...fields };
    expect(findMistakes(PLACE, { ...GOOD_PLACE, locator })).toEqual([]);
  });

  it("is refused by the name of its own field when it is no object", () => {
    assertRefused(PLACE, { ...GOOD_PLACE, locator: 42 }, "locator");
  });
});
