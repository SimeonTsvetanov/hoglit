import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SCREEN_LAYERS, type ScreenName } from "./feature.ts";
import { layOutScreens, sortByLayer } from "./lay-out-screens.ts";
import type { OpenScreen } from "./open-screen.ts";

/** As in wave 4: the shelf, and the hedgehog's home above it, because that is the one a phone shows first. */
const HOME: readonly ScreenName[] = ["main.shelf", "companion.home"];

const asScreens = (names: readonly ScreenName[]): readonly OpenScreen[] =>
  names.map((name) => ({ name }));

/** Writes what the reader can see: the name and the page of every screen that is not covered. */
const seen = (names: readonly ScreenName[], pageCount: 1 | 2): string =>
  layOutScreens(asScreens(names), pageCount)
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
    [
      "an alert, and nothing beside it",
      ["companion.room", "full.reader", "sheet.menu", "alert.ask"],
      "alert.ask:only",
      "alert.ask:right",
    ],
  ] as const)("%s", (_, open, onOne, onTwo) => {
    expect(seen([...HOME, ...open], 1)).toBe(onOne);
    expect(seen([...HOME, ...open], 2)).toBe(onTwo);
  });
});

describe("in a wide window that no hinge divides", () => {
  const seenWhole = (open: readonly ScreenName[]): string =>
    layOutScreens(asScreens([...HOME, ...open]), 2, false, true)
      .filter(({ isCovered }) => !isCovered)
      .map(({ name, page }) => `${name}:${page}`)
      .join(" ");

  it.each([
    ["the home screen fills the window", [], "companion.home:both"],
    ["so does a screen over it", ["companion.room", "main.month"], "main.month:both"],
    ["a sheet stands in the middle", ["main.month", "sheet.menu"], "sheet.menu:both"],
    [
      "a sheet over the player, which has no text to read beside it",
      ["full.player", "sheet.speed"],
      "sheet.speed:both",
    ],
    ["so does an alert, also over a book", ["full.reader", "alert.ask"], "alert.ask:both"],
    [
      "but a sheet of a book leaves the text in sight",
      ["full.reader", "sheet.text"],
      "full.reader:left sheet.text:right",
    ],
  ] as const)("%s", (_, open, expected) => {
    expect(seenWhole(open)).toBe(expected);
  });
});

/** Any screens in any order, each once. */
const anyNames = fc
  .uniqueArray(fc.tuple(fc.constantFrom(...SCREEN_LAYERS), fc.constantFrom("a", "b", "c")), {
    selector: (parts) => parts.join("."),
  })
  .map((all) => all.map(([layer, own]): ScreenName => `${layer}.${own}`));

it.each<[string, readonly ScreenName[]]>([
  ["a book over both pages", ["companion.room", "full.reader"]],
  ["a book beside a sheet", ["companion.room", "full.reader", "sheet.menu"]],
])("under an alert every screen stays on its page: %s", (_, names) => {
  const open = asScreens(names);
  const pagesOf = (screens: readonly OpenScreen[]) =>
    layOutScreens(screens, 2).map(({ page }) => page);
  expect(pagesOf([...open, { name: "alert.ask" }])).toEqual([...pagesOf(open), "right"]);
});

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
describe("whatever is open", () => {
  it("the top screen is seen, and no page shows two", () =>
    fc.assert(
      fc.property(anyNames, fc.constantFrom(1, 2), (opened, pageCount) => {
        const screens = [...asScreens(HOME), ...sortByLayer(asScreens(opened))];
        const shown = layOutScreens(screens, pageCount);
        expect(shown).toMatchObject(screens);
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
        const inLayer = (layer: string): readonly ScreenName[] =>
          names.filter((name) => name.startsWith(`${layer}.`));
        expect(sortByLayer(asScreens(names))).toEqual(asScreens(SCREEN_LAYERS.flatMap(inLayer)));
      }),
    ));
});
