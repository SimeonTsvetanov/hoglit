import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SCREEN_LAYERS, type ScreenName } from "./feature.ts";
import {
  isBookId,
  keyOf,
  NO_BOOK,
  type OpenScreen,
  readAddress,
  withoutMissingBooks,
  withoutRepeats,
  writeAddress,
} from "./open-screen.ts";

/** As long as the fingerprint of a file, the longest id there is. */
const FINGERPRINT = "9f".repeat(32);

describe("readAddress", () => {
  it.each<[string, readonly OpenScreen[]]>([
    ["", []],
    ["#main.a/sheet.menu", [{ name: "main.a" }, { name: "sheet.menu" }]],
  ])("reads %s", (hash, screens) => {
    expect(readAddress(hash)).toEqual(screens);
  });

  it.each<[string, ScreenName]>([
    ["#full.reader", "full.reader"],
    ["#full.other", "full.other"],
    ["#full.reader:", "full.reader"],
    [`#full.reader:${FINGERPRINT}`, "full.reader"],
    ["#full.reader:a1:b2", "full.reader"],
    ["#full.reader:%D0%B8", "full.reader"],
    ["#alert.ask:a1", "alert.ask"],
    ["#alert.ask:", "alert.ask"],
  ])("reads %s as a screen whose book nobody has named", (hash, name) => {
    expect(readAddress(`${hash}/main.a`)).toEqual([{ name, bookId: NO_BOOK }, { name: "main.a" }]);
  });

  it.each(["#nonsense", "#:a1", "#nonsense:a1"])("leaves out %s", (hash) => {
    expect(readAddress(`${hash}/main.a`)).toEqual([{ name: "main.a" }]);
  });
});

it("writeAddress names the screens and none of their books", () => {
  const screens = [{ name: "full.reader", bookId: FINGERPRINT }, { name: "sheet.menu" }] as const;
  expect(writeAddress(screens)).toBe("#full.reader/sheet.menu");
});

it("an id has 1 to 128 letters, digits and hyphens, so most titles are none", () => {
  const titles = ["Pride and Prejudice", "Под игото", "Dr.", "a1\nUnder the Yoke"];
  expect([...titles, "", "a_1", "a".repeat(129)].filter(isBookId)).toEqual([]);
  const ids = [FINGERPRINT, "3f2b8c1e-5d4a-4f6b-9c7d-0e1f2a3b4c5d", "a".repeat(128)];
  expect(ids.filter(isBookId)).toEqual(ids);
});

it("a screen that is there twice stands where it was first and shows the later book", () => {
  const screens = [
    { name: "full.reader", bookId: "a1" },
    { name: "main.a" },
    { name: "full.reader", bookId: "b2" },
  ] as const;
  expect(withoutRepeats(screens).map(keyOf)).toEqual(["full.reader:b2", "main.a"]);
});

describe("withoutMissingBooks", () => {
  it.each([
    ["leaves everything when no book is missing", "a1", "b2", 4],
    ["takes the screen and what lies over it", "gone", "b2", 1],
    ["leaves what lies below", "a1", "gone", 3],
  ])("%s", (_, bookId, askedBookId, left) => {
    const screens: readonly OpenScreen[] = [
      { name: "main.a" },
      { name: "full.reader", bookId },
      { name: "sheet.menu" },
      { name: "alert.ask", bookId: askedBookId },
    ];
    expect(withoutMissingBooks(screens, new Set(["gone"]))).toEqual(screens.slice(0, left));
  });
});

const anyName = fc
  .tuple(fc.constantFrom(...SCREEN_LAYERS), fc.stringMatching(/^[A-Za-z\d-]{1,12}$/))
  .map(([layer, own]) => `${layer}.${own}` as const);
const anyScreen: fc.Arbitrary<OpenScreen> = fc.record(
  { name: anyName, bookId: fc.stringMatching(/^[A-Za-z\d-]{1,128}$/) },
  { requiredKeys: ["name"] },
);
const namesOf = (screens: readonly OpenScreen[]) => screens.map(({ name }) => name);

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
describe("whatever stands in the address", () => {
  it("the names that were written are read again, and nothing else is written", () =>
    fc.assert(
      fc.property(fc.array(anyScreen), (screens) => {
        const address = writeAddress(screens);
        expect(namesOf(readAddress(address))).toEqual(namesOf(screens));
        expect(address.slice(1)).toBe(namesOf(screens).join("/"));
      }),
    ));

  it("reading it never fails, and gives only what can be written", () =>
    fc.assert(
      fc.property(
        fc.array(fc.oneof(fc.string(), fc.constantFrom("/", ":", "full.reader", "a1"))),
        (parts) => {
          const screens = readAddress(`#${parts.join("")}`);
          expect(namesOf(readAddress(writeAddress(screens)))).toEqual(namesOf(screens));
        },
      ),
    ));
});
