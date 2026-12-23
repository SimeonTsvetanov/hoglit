import { describe, expect, it, vi } from "vitest";
import { type AppModule, startRegistry } from "../registry/index.ts";
import type { HasBook } from "./feature.ts";
import { createFindMissingBooks, type FindMissingBooks } from "./missing-books.ts";
import { readAddress } from "./open-screen.ts";
import { featureWith } from "./test/feature-with.ts";

/** Makes a feature that is asked whether a book is on the shelf. The reader can turn it off. */
const knowing = (id: `feature.${string}`, load: () => Promise<HasBook>): AppModule =>
  featureWith(id, { "app.has-book": load }, { by: ["personal"], readerNotices: "Nothing" });

function searchIn(modules: readonly AppModule[], off: readonly AppModule[] = []): FindMissingBooks {
  return createFindMissingBooks(
    startRegistry({
      modules,
      bodies: [],
      dormant: new Set(),
      hasPro: true,
      personalOff: new Set(off.map(({ id }) => id)),
      savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
    }),
  );
}

describe("the books of an address", () => {
  it("are asked for once each, and those that are not on the shelf are named", async () => {
    const hasBook = vi.fn<HasBook>((bookId) => Promise.resolve(bookId === "a1"));
    const find = searchIn([knowing("feature.one", () => Promise.resolve(hasBook))]);
    const screens = readAddress("#main.a:a1/full.reader:gone/sheet.contents:gone/alert.ask");
    expect(await find(screens)).toEqual(new Set(["gone"]));
    expect(hasBook.mock.calls.map(([bookId, { send }]) => [bookId, typeof send])).toEqual([
      ["a1", "function"],
      ["gone", "function"],
    ]);
  });

  it("load nothing when there are none", async () => {
    const load = vi.fn<() => Promise<HasBook>>();
    const find = searchIn([knowing("feature.one", load)]);
    expect(await find(readAddress("#main.a/sheet.menu"))).toEqual(new Set());
    expect(load).not.toHaveBeenCalled();
  });

  it("are asked of the first module that is on", async () => {
    const no = knowing("feature.one", () => Promise.resolve(() => Promise.resolve(false)));
    const yes = knowing("feature.two", () => Promise.resolve(() => Promise.resolve(true)));
    const screens = readAddress("#full.reader:a1");
    expect(await searchIn([no, yes])(screens)).toEqual(new Set(["a1"]));
    expect(await searchIn([no, yes], [no])(screens)).toEqual(new Set());
  });
});

describe("without an answer", () => {
  it("a book counts as there when the module fails, so that nobody is told it is gone", async () => {
    const error = vi.spyOn(console, "error").mockReturnValue();
    const cause = new Error("no answer");
    const find = searchIn([knowing("feature.one", () => Promise.reject(cause))]);
    expect(await find(readAddress("#full.reader:a1"))).toEqual(new Set());
    expect(error.mock.calls).toEqual([
      [
        "feature.one failed to say whether a book is on the shelf, so the screen of the book opens unasked. " +
          'The cause follows; repair the function in its slot "app.has-book".',
        cause,
      ],
    ]);
  });

  it("a book counts as missing when no module keeps any", async () => {
    const error = vi.spyOn(console, "error").mockReturnValue();
    expect(await searchIn([])(readAddress("#full.reader:a1"))).toEqual(new Set(["a1"]));
    expect(error.mock.calls).toEqual([
      [
        "The address names a book, and no running module can say whether it is on the shelf, so it counts as missing. " +
          'Fill the slot "app.has-book" in the module that keeps the books.',
      ],
    ]);
  });
});
