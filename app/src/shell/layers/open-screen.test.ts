import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SCREEN_LAYERS } from "./feature.ts";
import {
  isBookId,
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
    [`#full.reader:${FINGERPRINT}`, [{ name: "full.reader", bookId: FINGERPRINT }]],
    [
      "#full.reader:a1/alert.ask:b2",
      [
        { name: "full.reader", bookId: "a1" },
        { name: "alert.ask", bookId: "b2" },
      ],
    ],
  ])("reads %s", (hash, screens) => {
    expect(readAddress(hash)).toEqual(screens);
  });

  it.each([
    "#full.reader:",
    "#full.reader:a1:b2",
    "#full.reader:a_1",
    "#full.reader:%D0%B8",
    `#full.reader:${"a".repeat(129)}`,
  ])("reads %s as a screen whose book nobody has", (hash) => {
    expect(readAddress(`${hash}/main.a`)).toEqual([
      { name: "full.reader", bookId: NO_BOOK },
      { name: "main.a" },
    ]);
  });

  it.each(["#nonsense", "#:a1", "#nonsense:a1"])("leaves out %s", (hash) => {
    expect(readAddress(`${hash}/main.a`)).toEqual([{ name: "main.a" }]);
  });
});

it("no title with a space, a full stop or a Cyrillic letter can be the id of a book", () => {
  expect(["Pride and Prejudice", "Под игото", "Dr.", ""].filter(isBookId)).toEqual([]);
  const ids = [FINGERPRINT, "3f2b8c1e-5d4a-4f6b-9c7d-0e1f2a3b4c5d", "a".repeat(128)];
  expect(ids.filter(isBookId)).toEqual(ids);
});

it("a screen that is named twice stands where it was named first and shows the later book", () => {
  expect(withoutRepeats(readAddress("#full.reader:a1/main.a/full.reader:b2"))).toEqual(
    readAddress("#full.reader:b2/main.a"),
  );
});

describe("withoutMissingBooks", () => {
  it.each([
    [
      "leaves everything when no book is missing",
      "#main.a/full.reader:a1/sheet.menu",
      "#main.a/full.reader:a1/sheet.menu",
    ],
    ["takes the screen and what lies over it", "#main.a/full.reader:gone/sheet.menu", "#main.a"],
    ["leaves what lies below", "#main.a/full.reader:a1/alert.ask:gone", "#main.a/full.reader:a1"],
  ])("%s", (_, open, left) => {
    expect(writeAddress(withoutMissingBooks(readAddress(open), new Set(["gone"])))).toBe(left);
  });
});

const anyScreen = fc.record(
  {
    name: fc
      .tuple(fc.constantFrom(...SCREEN_LAYERS), fc.stringMatching(/^[A-Za-z\d-]{1,12}$/))
      .map(([layer, own]) => `${layer}.${own}` as const),
    bookId: fc.stringMatching(/^[A-Za-z\d-]{1,128}$/),
  },
  { requiredKeys: ["name"] },
);

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
describe("whatever stands in the address", () => {
  it("what was written is read again", () =>
    fc.assert(
      fc.property(fc.array(anyScreen), (screens) => {
        expect(readAddress(writeAddress(screens))).toEqual(screens);
      }),
    ));

  it("reading it never fails, and gives only what can be written", () =>
    fc.assert(
      fc.property(
        fc.array(fc.oneof(fc.string(), fc.constantFrom("/", ":", "full.reader", "a1"))),
        (parts) => {
          const screens = readAddress(`#${parts.join("")}`);
          expect(readAddress(writeAddress(screens))).toEqual(screens);
        },
      ),
    ));
});
