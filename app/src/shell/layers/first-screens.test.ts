// What the app begins with when the address names a book. Without one it is tested through openFirstScreen, in
// address.test.ts.
import { describe, expect, it } from "vitest";
import { startRegistry } from "../registry/index.ts";
import type { ScreenName } from "./feature.ts";
import { chooseFirstScreens } from "./first-screens.ts";
import { NO_BOOK, writeAddress } from "./open-screen.ts";
import { featureWith } from "./test/feature-with.ts";

/** Chooses for an address in which the book "gone" is not on the shelf. `opening` is what a module asks for. */
async function choose(hash: string, opening?: ScreenName) {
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
    hash,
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
  return [writeAddress(first), isBookMissing];
}

describe("an address with a book", () => {
  it.each([
    [
      "on the shelf opens it",
      "#full.reader:a1/sheet.contents",
      "#full.reader:a1/sheet.contents",
      false,
    ],
    ["that nobody has opens the shelf and says so", "#full.reader:gone/sheet.contents", "", true],
    ["with a title for an id does the same", "#full.reader:Dr.%20No/sheet.contents", "", true],
    ["that nobody has leaves what lay below", "#main.a/full.reader:gone", "#main.a", true],
  ])("%s", async (_, hash, first, isBookMissing) => {
    expect(await choose(hash)).toEqual([first, isBookMissing]);
  });

  it("that nobody has gives a new reader the first run, without a word about the shelf", async () => {
    expect(await choose("#full.reader:gone", "main.first-run")).toEqual(["#main.first-run", false]);
  });

  it("that nobody has does not begin the first run when the address names the shelf too", async () => {
    expect(await choose("#main.shelf/full.reader:gone", "main.first-run")).toEqual(["", true]);
  });
});
