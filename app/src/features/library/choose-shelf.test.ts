import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it, vi } from "vitest";
import { arrangeShelf, type ShelfBook, sortIntoShelves } from "./arrange-shelf.ts";
import {
  addPaperBook,
  beginBook,
  endBook,
  forgetWish,
  orderWishes,
  sayOpinion,
  wantBook,
} from "./choose-shelf.ts";
import { keepFinished } from "./hear-events.ts";
import { readRecords } from "./shelf-store.ts";

/** A shelf with three books that nobody has opened. */
async function start() {
  const storage = createMemoryStorage();
  const heard: Promise<void>[] = [];
  const context = {
    bodyOf: (port: unknown) => (port === storagePort ? storage : undefined),
    // The bus: the shelf hears of a finished book, as in the app.
    send: vi.fn((name: string, payload: { bookId: string }) => {
      if (name === "book.finished") heard.push(Promise.resolve(keepFinished(payload, context)));
    }),
  } as unknown as ModuleContext;
  for (const id of ["a", "b", "c"]) {
    const book = { title: id, authors: [], addedAt: 1, isOnShelf: true, isFinished: false };
    valueOf(await storage.change(BOOK, id, () => book));
    const edition = { bookId: id, medium: "text", format: "epub" } as const;
    valueOf(await storage.change(EDITION, id, () => edition));
  }
  const books = async (): Promise<readonly ShelfBook[]> => {
    await Promise.all(heard);
    const read = await readRecords(storage);
    if (read === undefined) throw new Error("The storage refused to read the shelf.");
    const { toContinue, others } = arrangeShelf(read.records);
    return toContinue === undefined ? others : [toContinue, ...others];
  };
  const shelves = async () => sortIntoShelves(await books());
  const find = async (id: string): Promise<ShelfBook> => {
    const found = (await books()).find((book) => book.id === id);
    if (found === undefined) throw new Error(`No book "${id}" stands on the shelf.`);
    return found;
  };
  return { storage, context, shelves, find };
}

const idsOf = (books: readonly ShelfBook[]): string[] => books.map(({ id }) => id);

describe("a book that the reader puts on a shelf", () => {
  it("stands behind the other wishes, and goes back where it was", async () => {
    const { context, shelves } = await start();
    await wantBook(context, "b");
    await wantBook(context, "a");
    expect(idsOf((await shelves()).wanted)).toEqual(["b", "a"]);
    await forgetWish(context, "b");
    expect(idsOf((await shelves()).new)).toContain("b");
  });

  it("begins at its beginning, and keeps the place that it has", async () => {
    const { storage, context, find, shelves } = await start();
    await wantBook(context, "a");
    expect(await beginBook(context, await find("a"))).toBeUndefined();
    expect(idsOf((await shelves()).started)).toEqual(["a"]);
    const place = valueOf(await storage.read(PLACE, "a"));
    await wantBook(context, "a");
    await beginBook(context, await find("a"));
    expect(valueOf(await storage.read(PLACE, "a"))).toEqual(place);
  });

  it("is finished today, and is not finished once it is wanted again", async () => {
    const { storage, context, shelves } = await start();
    await endBook(context, "a");
    expect(idsOf((await shelves()).finished)).toEqual(["a"]);
    expect(valueOf(await storage.read(BOOK, "a"))?.finishedAt).toBeGreaterThan(1);
    await wantBook(context, "a");
    expect(idsOf((await shelves()).wanted)).toEqual(["a"]);
    expect(valueOf(await storage.read(BOOK, "a"))?.finishedAt).toBeUndefined();
  });
});

describe("the wishes", () => {
  it("get the order that the reader gives them", async () => {
    const { context, shelves } = await start();
    for (const id of ["a", "b", "c"]) await wantBook(context, id);
    await orderWishes(context, (await shelves()).wanted, { bookId: "c", to: 0 });
    expect(idsOf((await shelves()).wanted)).toEqual(["c", "a", "b"]);
  });
});

describe("an opinion", () => {
  it("is kept without spaces around it, and an empty one is none", async () => {
    const { context, find } = await start();
    await sayOpinion(context, "a", { paws: 4, sentence: "  Топла.  " });
    expect((await find("a")).opinion).toEqual({ paws: 4, sentence: "Топла." });
    await sayOpinion(context, "a", { sentence: " " });
    expect((await find("a")).opinion).toBeUndefined();
  });
});

describe("a book of paper", () => {
  it("is wanted, begun and finished as every other, without a place", async () => {
    const { storage, context, find, shelves } = await start();
    const { bookId } = valueOf(await addPaperBook(context, " Под игото "));
    expect(await find(bookId)).toMatchObject({
      title: "Под игото",
      shelf: "wanted",
      isPaper: true,
    });
    await beginBook(context, await find(bookId));
    expect(idsOf((await shelves()).started)).toEqual([bookId]);
    expect((await find(bookId)).reading).toEqual({ state: "started" });
    expect(valueOf(await storage.read(PLACE, bookId))).toBeUndefined();
    await endBook(context, bookId);
    expect(idsOf((await shelves()).finished)).toEqual([bookId]);
  });
});
