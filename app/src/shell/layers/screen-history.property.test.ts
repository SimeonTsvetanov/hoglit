// Opening, closing, Back, Forward, a reload and an address written by hand, in any order.
import * as fc from "fast-check";
import { expect, it } from "vitest";
import type { ScreenName } from "./feature.ts";
import { keyOf, withoutMissingBooks } from "./open-screen.ts";
import type { ScreenHistory } from "./screen-history.ts";
import {
  answerBooks,
  expectOpen,
  keysOf,
  LOST_BOOK,
  LOST_BOOKS,
  open,
  type OpenPage,
  start,
} from "./test/open-page.ts";

/** A screen of each layer, and of one layer two. */
const anyName = fc.constantFrom<ScreenName[]>(
  "companion.room",
  "main.a",
  "main.b",
  "full.reader",
  "sheet.menu",
  "alert.ask",
);
const anyBook = fc.constantFrom(undefined, "a1", "b2");
/** Nothing over the home screen, or a screen that a module asks for. */
const anyStart = fc.constantFrom<ScreenName[][]>([], ["main.a"]);
type Step =
  | { readonly does: "open"; readonly name: ScreenName; readonly bookId: string | undefined }
  | { readonly does: "close"; readonly name: ScreenName }
  | { readonly does: "settle" | "reload" | "Back" | "Forward" | "answer" }
  | { readonly repeatsBy: "address bar" | "link" }
  | { readonly writes: string };
/** Everything that can happen, in any order. */
const anyStep: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 2,
    arbitrary: fc.record({ does: fc.constant("open" as const), name: anyName, bookId: anyBook }),
  },
  { weight: 2, arbitrary: fc.record({ does: fc.constant("close" as const), name: anyName }) },
  {
    weight: 4,
    arbitrary: fc.record({
      does: fc.constantFrom(
        "settle" as const,
        "reload" as const,
        "Back" as const,
        "Forward" as const,
        "answer" as const,
      ),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({ repeatsBy: fc.constantFrom("address bar" as const, "link" as const) }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      // Without a name it is an address that names no screen. An old one still has the ids of books.
      writes: fc
        .uniqueArray(
          fc.record({ name: anyName, bookId: fc.oneof(anyBook, fc.constant(LOST_BOOK)) }),
          { selector: ({ name }) => name },
        )
        .map((screens) => `#${screens.map(keyOf).join("/") || "nonsense"}`),
    }),
  },
);

/** Takes one step and returns the screens of the page, which a reload replaces. */
async function take(step: Step, { browser, screens }: OpenPage): Promise<ScreenHistory> {
  if ("writes" in step) {
    browser.writeAddress(step.writes);
    return screens;
  }
  if ("repeatsBy" in step) {
    // Without an address after the page there is nothing to repeat: a browser loads the whole page again.
    if (browser.address !== "") browser.repeatAddress(step.repeatsBy);
    return screens;
  }
  switch (step.does) {
    case "open":
      screens.open(step.name, step.bookId);
      break;
    case "close":
      screens.close(step.name);
      break;
    case "settle":
      browser.settle();
      break;
    case "answer":
      await answerBooks();
      break;
    case "reload":
      browser.reload();
      return start(browser);
    case "Back":
      browser.travel(-1);
      break;
    case "Forward":
      browser.travel(1);
      break;
  }
  return screens;
}

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
it("whatever happens, the address names what is open and no book, a reload keeps the books, no Back is dead, and none leaves the app too early", () =>
  fc.assert(
    fc.property(anyStart, fc.array(anyStep, { maxLength: 30 }), async (asked, steps) => {
      const { browser, screens: started } = open("", asked);
      let screens = started;
      let hasWrittenOver = false;
      for (const step of steps) {
        const before = keysOf(screens);
        const kept = withoutMissingBooks(screens.current().screens, LOST_BOOKS).map(keyOf);
        const wasWaiting = browser.isWaiting;
        // Over open screens a hand can write the same ones once more. Back then returns to the same, and that is right.
        // So it is when anything loads an address while our own way back has not arrived: its entry gets the same screens.
        hasWrittenOver ||=
          ("writes" in step && (before.length > 0 || wasWaiting)) ||
          ("repeatsBy" in step && (step.repeatsBy === "address bar" || wasWaiting));
        screens = await take(step, { browser, screens });
        const isBack = "does" in step && step.does === "Back";
        if (browser.hasLeft) {
          // Only the reader leaves the app, and only from the first entry, which holds what the app began with.
          expect(isBack).toBe(true);
          expect(before.length).toBeLessThanOrEqual(asked.length);
          return;
        }
        if ("does" in step && step.does === "reload") expect(keysOf(screens)).toEqual(kept);
        if ("repeatsBy" in step && !wasWaiting) expect(keysOf(screens)).toEqual(before);
        if (isBack && !hasWrittenOver) expect(keysOf(screens)).not.toEqual(before);
      }
      await answerBooks();
      browser.settle();
      expectOpen({ browser, screens }, ...keysOf(screens));
      expect(browser.askedAddresses.filter((address) => address.includes(":"))).toEqual([]);
    }),
    { numRuns: 2000 },
  ));
