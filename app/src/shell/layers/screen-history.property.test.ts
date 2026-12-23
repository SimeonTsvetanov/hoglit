// Opening, closing, Back, Forward, a reload and an address written by hand, in any order.
import * as fc from "fast-check";
import { expect, it } from "vitest";
import type { ScreenName } from "./feature.ts";
import type { ScreenHistory } from "./screen-history.ts";
import { expectOpen, open, type OpenPage, start } from "./test/open-page.ts";

/** Five screens, two of them in one layer. */
const anyName = fc.constantFrom<ScreenName[]>(
  "companion.room",
  "main.a",
  "main.b",
  "full.reader",
  "sheet.menu",
);
/** Nothing over the home screen, or a screen that a module asks for. */
const anyStart = fc.constantFrom<ScreenName[][]>([], ["main.a"]);
type Step =
  | { readonly does: "open" | "close"; readonly name: ScreenName }
  | { readonly does: "settle" | "reload" | "Back" | "Forward" }
  | { readonly writes: string };
/** Everything that can happen, in any order. */
const anyStep: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      does: fc.constantFrom("open" as const, "close" as const),
      name: anyName,
    }),
  },
  {
    weight: 4,
    arbitrary: fc.record({
      does: fc.constantFrom(
        "settle" as const,
        "reload" as const,
        "Back" as const,
        "Forward" as const,
      ),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      // Without a name it is an address that names no screen.
      writes: fc.uniqueArray(anyName).map((names) => `#${names.join("/") || "nonsense"}`),
    }),
  },
);

/** Takes one step and returns the screens of the page, which a reload replaces. */
function take(step: Step, { browser, screens }: OpenPage): ScreenHistory {
  if ("name" in step) screens[step.does](step.name);
  else if ("writes" in step) {
    // A browser takes the address that is there already for a reload.
    if (step.writes !== browser.address) browser.writeAddress(step.writes);
  } else if (step.does === "settle") browser.settle();
  else if (step.does === "reload") {
    browser.reload();
    return start(browser);
  } else browser.travel(step.does === "Back" ? -1 : 1);
  return screens;
}

// A failure prints its seed and path: repeat it with fc.assert(property, { seed, path, endOnFailure: true }).
it("whatever happens, the address names what is open, no Back is dead, and none leaves the app too early", () =>
  fc.assert(
    fc.property(anyStart, fc.array(anyStep, { maxLength: 30 }), (asked, steps) => {
      const { browser, screens: started } = open("", asked);
      let screens = started;
      let hasWrittenOver = false;
      for (const step of steps) {
        const before = screens.current().names;
        // Over open screens a hand can write the same ones once more. Back then returns to the same, and that is right.
        // So it is when the hand writes while our own way back has not arrived: that entry then gets the same screens.
        hasWrittenOver ||= "writes" in step && (before.length > 0 || browser.isWaiting);
        screens = take(step, { browser, screens });
        const isBack = "does" in step && step.does === "Back";
        if (browser.hasLeft) {
          // Only the reader leaves the app, and only from the first entry, which holds what the app began with.
          expect(isBack).toBe(true);
          expect(before.length).toBeLessThanOrEqual(asked.length);
          return;
        }
        if (isBack && !hasWrittenOver) expect(screens.current().names).not.toEqual(before);
      }
      browser.settle();
      expectOpen({ browser, screens }, ...screens.current().names);
    }),
    { numRuns: 2000 },
  ));
