// What the app begins with when the history brings back a book. Without one it is tested through openFirstScreen, in
// address.test.ts.
import { describe, expect, it, vi } from "vitest";
import { startRegistry } from "../registry/index.ts";
import type { HeldBackScreen, ScreenName } from "./feature.ts";
import { chooseFirstScreens } from "./first-screens.ts";
import { keyOf, NO_BOOK, type OpenScreen } from "./open-screen.ts";
import { featureWith } from "./test/feature-with.ts";

const SHELF: OpenScreen = { name: "main.shelf" };
const LOWER: OpenScreen = { name: "main.a" };
const CONTENTS: OpenScreen = { name: "sheet.contents" };
const reader = (bookId: string): OpenScreen => ({ name: "full.reader", bookId });

const HELD_BACK: HeldBackScreen = { name: "full.reader", bookId: "held", title: "Walden" };

/** What the made-up module answers when the shell asks it. */
interface Answers {
  /** The screen to begin with. */
  readonly opening?: ScreenName;
  /** Told only at a start without a book or with this one, as the slot asks. */
  readonly heldBack?: HeldBackScreen;
}

/** Chooses when the book "gone" is not on the shelf. */
async function choose(asked: readonly OpenScreen[], { opening, heldBack }: Answers = {}) {
  const screen = () => Promise.resolve(() => null);
  const feature = featureWith("feature.made-up", {
    "main.shelf": screen,
    "main.a": screen,
    "main.first-run": screen,
    "full.reader": screen,
    "sheet.contents": screen,
    "app.opening": () => Promise.resolve(() => Promise.resolve(opening)),
    "app.held-back": () =>
      Promise.resolve((bookId = heldBack?.bookId) =>
        Promise.resolve(bookId === heldBack?.bookId ? heldBack : undefined),
      ),
  });
  const screens = await chooseFirstScreens({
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
  return { ...screens, first: screens.first.map(keyOf) };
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
    expect(await choose(asked)).toEqual({ first, isBookMissing, heldBack: undefined });
  });

  it("gives a new reader the first run when nobody has it, without a word about the shelf", async () => {
    expect(await choose([reader("gone")], { opening: "main.first-run" })).toMatchObject({
      first: ["main.first-run"],
      isBookMissing: false,
    });
  });

  it("does not begin the first run when the address names the shelf too", async () => {
    expect(await choose([SHELF, reader("gone")], { opening: "main.first-run" })).toMatchObject({
      first: [],
      isBookMissing: true,
    });
  });
});

describe("a book that ended the app while it opened", () => {
  it.each([
    ["and all that lay over it", [LOWER, reader("held"), CONTENTS], ["main.a"]],
    ["also when no address names it", [], []],
  ])("stays closed, %s, and the reader is told", async (_, asked, first) => {
    expect(await choose(asked, { heldBack: HELD_BACK })).toEqual({
      first,
      isBookMissing: false,
      heldBack: HELD_BACK,
    });
  });

  it("keeps no other book from opening", async () => {
    expect(await choose([reader("a1")], { heldBack: HELD_BACK })).toMatchObject({
      first: ["full.reader:a1"],
      heldBack: undefined,
    });
  });

  it("is not spoken of over the first run", async () => {
    const answers = { heldBack: HELD_BACK, opening: "main.first-run" } as const;
    expect(await choose([], answers)).toMatchObject({
      first: ["main.first-run"],
      heldBack: undefined,
    });
  });

  it("opens like any other when the module cannot say", async () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    const heldBack = {
      get bookId(): string {
        throw new Error("on purpose");
      },
    } as unknown as HeldBackScreen; // because only a mistake in a module answers like this
    expect(await choose([reader("held")], { heldBack })).toMatchObject({
      first: ["full.reader:held"],
      heldBack: undefined,
    });
    expect(report).toHaveBeenCalledWith(
      expect.stringContaining('repair the function in its slot "app.held-back"'),
      new Error("on purpose"),
    );
  });
});
