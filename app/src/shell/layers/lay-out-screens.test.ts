import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SCREEN_LAYERS, type ScreenName } from "./feature.ts";
import { layOutScreens, sortByLayer } from "./lay-out-screens.ts";

/** As in wave 1: the shelf, and the hedgehog's home above it, because that is the one a phone shows first. */
const HOME: readonly ScreenName[] = ["main.shelf", "companion.home"];

/** Writes what the reader can see: the name and the page of every screen that is not covered. */
const seen = (names: readonly ScreenName[], pageCount: 1 | 2): string =>
  layOutScreens(names, pageCount)
    .filter(({ isCovered }) => !isCovered)
    .map(({ name, page }) => `${name}:${page}`)
    .join(" ");

describe("over the home screens the reader sees", () => {
  it.each([
    ["nothing else", [], "companion.home:only", "main.shelf:right companion.home:left"],
    [
      "a place of the hedgehog and a screen",
      ["companion.room", "main.month"],
      "main.month:only",
      "companion.room:left main.month:right",
    ],
    [
      "a place of the hedgehog",
      ["companion.room"],
      "companion.room:only",
      "main.shelf:right companion.room:left",
    ],
    ["a book", ["full.reader"], "full.reader:only", "full.reader:both"],
    [
      "a book and a sheet: on two pages the text stays beside it",
      ["full.reader", "sheet.contents"],
      "sheet.contents:only",
      "full.reader:left sheet.contents:right",
    ],
    [
      "a sheet over a screen",
      ["main.month", "sheet.menu"],
      "sheet.menu:only",
      "companion.home:left sheet.menu:right",
    ],
  ] as const)("%s", (_, open, onOne, onTwo) => {
    expect(seen([...HOME, ...open], 1)).toBe(onOne);
    expect(seen([...HOME, ...open], 2)).toBe(onTwo);
  });
});

/** Any screens in any order, each once. */
const anyNames = fc
  .uniqueArray(fc.tuple(fc.constantFrom(...SCREEN_LAYERS), fc.constantFrom("a", "b", "c")), {
    selector: (parts) => parts.join("."),
  })
  .map((all) => all.map(([layer, own]): ScreenName => `${layer}.${own}`));

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
describe("whatever is open", () => {
  it("the top screen is seen, and no page shows two", () =>
    fc.assert(
      fc.property(anyNames, fc.constantFrom(1, 2), (opened, pageCount) => {
        const names = [...HOME, ...sortByLayer(opened)];
        const shown = layOutScreens(names, pageCount);
        expect(shown.map(({ name }) => name)).toEqual(names);
        expect(shown.at(-1)?.isCovered).toBe(false);
        const pages = shown
          .filter(({ isCovered }) => !isCovered)
          .flatMap(({ page }) => (page === "both" ? ["left", "right"] : [page]));
        expect(new Set(pages).size).toBe(pages.length);
      }),
    ));

  it("sorting keeps every screen, and the order within a layer", () =>
    fc.assert(
      fc.property(anyNames, (names) => {
        const inLayer = (all: readonly ScreenName[], layer: string): readonly ScreenName[] =>
          all.filter((name) => name.startsWith(`${layer}.`));
        expect(sortByLayer(names)).toEqual(SCREEN_LAYERS.flatMap((layer) => inLayer(names, layer)));
      }),
    ));
});
