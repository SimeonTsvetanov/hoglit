// What the app begins with when the history brings back a book. Without one it is tested through openFirstScreen, in
// address.test.ts.
import { describe, expect, it } from "vitest";
import { startRegistry } from "../registry/index.ts";
import type { ScreenName } from "./feature.ts";
import { chooseFirstScreens } from "./first-screens.ts";
import { keyOf, NO_BOOK, type OpenScreen } from "./open-screen.ts";
import { featureWith } from "./test/feature-with.ts";

const SHELF: OpenScreen = { name: "main.shelf" };
const LOWER: OpenScreen = { name: "main.a" };
const CONTENTS: OpenScreen = { name: "sheet.contents" };
const reader = (bookId: string): OpenScreen => ({ name: "full.reader", bookId });

/** Chooses when the book "gone" is not on the shelf. `opening` is what a module asks for. */
async function choose(asked: readonly OpenScreen[], opening?: ScreenName) {
  const screen = () => Promise.resolve(() => null);
  const feature = featureWith("feature.made-up", {
    "main.shelf": screen,
    "main.a": screen,
    "main.first-run": screen,
    "full.reader": screen,
    "sheet.contents": screen,
    "app.opening": () => Promise.resolve(() => Promise.resolve(opening)),
  });
  const { first, isBookMissing } = await chooseFirstScreens({
    asked,
    registry: startRegistry({
      modules: [feature],
      bodies: [],
      dormant: new Set(),
      hasPro: true,
      personalOff: new Set(),
      savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
    }),
    findMissingBooks: () => Promise.resolve(new Set(["gone", NO_BOOK])),
  });
  return [first.map(keyOf), isBookMissing];
}

describe("a book that the history brings back", () => {
  it.each([
    [
      "opens when it is on the shelf",
      [reader("a1"), CONTENTS],
      ["full.reader:a1", "sheet.contents"],
      false,
    ],
    ["opens the shelf and a sentence when nobody has it", [reader("gone"), CONTENTS], [], true],
    ["does the same when nobody has named it", [reader(NO_BOOK), CONTENTS], [], true],
    ["leaves what lay below when nobody has it", [LOWER, reader("gone")], ["main.a"], true],
  ])("%s", async (_, asked, first, isBookMissing) => {
    expect(await choose(asked)).toEqual([first, isBookMissing]);
  });

  it("gives a new reader the first run when nobody has it, without a word about the shelf", async () => {
    expect(await choose([reader("gone")], "main.first-run")).toEqual([["main.first-run"], false]);
  });

  it("does not begin the first run when the address names the shelf too", async () => {
    expect(await choose([SHELF, reader("gone")], "main.first-run")).toEqual([[], true]);
  });
});
