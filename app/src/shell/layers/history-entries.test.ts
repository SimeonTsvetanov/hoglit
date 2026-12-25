// What the state of an entry may hold. How the entries follow the open screens is tested in screen-history.test.ts and
// screen-history.books.test.ts.
import * as fc from "fast-check";
import { expect, it } from "vitest";
import { readScreens } from "./history-entries.ts";
import { isBookId, NO_BOOK } from "./open-screen.ts";
import { MadeUpBrowser } from "./test/made-up-browser.ts";
import { LOST_BOOKS, start } from "./test/open-page.ts";

/** Reads the screens of an entry with this state at `#full.reader/sheet.menu`. */
function readWith(state: unknown) {
  const { window } = new MadeUpBrowser("#full.reader/sheet.menu");
  window.history.replaceState(state, "");
  return readScreens(window);
}

const COUNTS = { depth: 2, below: 0, run: 1 };

it.each([
  ["the books that it names", { ...COUNTS, books: { "full.reader": "a1" } }, "a1"],
  ["no book when it says that there is none", { ...COUNTS, books: {} }, undefined],
  ["one that nobody has named when it says nothing", COUNTS, NO_BOOK],
  ["the same when another page has left it", { books: { "full.reader": "a1" } }, NO_BOOK],
])("the state gives %s", (_, state, bookId) => {
  expect(readWith(state)).toEqual([{ name: "full.reader", bookId }, { name: "sheet.menu" }]);
});

/** Any text but the id of a book that is not there: its screen closes, as it should. */
const anyText = fc.string().filter((text) => !LOST_BOOKS.has(text));
const anyBooks = fc.oneof(
  fc.anything(),
  fc.record({ "full.reader": fc.anything(), "sheet.menu": anyText }, { requiredKeys: [] }),
);
const anyState = fc.oneof(
  fc.anything(),
  anyBooks.map((books) => ({ ...COUNTS, books })),
);

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
it("whatever stands in the state, reading it never fails and gives no text that cannot be an id", () =>
  fc.assert(
    fc.property(anyState, (state) => {
      const screens = readWith(state);
      expect(screens.map(({ name }) => name)).toEqual(["full.reader", "sheet.menu"]);
      const ids = screens.flatMap(({ bookId }) => bookId ?? []);
      expect(ids.filter((id) => !isBookId(id))).toEqual([]);
    }),
  ));

const anyCount = fc.integer({ min: -50, max: 50 });
const anyCounts = fc.record({ depth: anyCount, below: anyCount, run: anyCount });

it("whatever stands in the state, the app starts and adds no more entries than it opens screens", () =>
  fc.assert(
    fc.property(fc.oneof(anyState, anyCounts), (state) => {
      const browser = new MadeUpBrowser("#main.a/sheet.menu");
      browser.window.history.replaceState(state, "");
      browser.askedAddresses.length = 0;
      const { screens } = start(browser).current();
      expect(screens.map(({ name }) => name)).toEqual(["main.a", "sheet.menu"]);
      // The first two mark the entry that is there: once to know it again, once with its books.
      expect(browser.askedAddresses.length).toBeLessThanOrEqual(2 + screens.length);
    }),
  ));
