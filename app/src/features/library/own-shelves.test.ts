import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import { arrangeShelf, listBooks } from "./arrange-shelf.ts";
import {
  bringShelfBack,
  makeOwnShelf,
  putOnOwnShelf,
  removeOwnShelf,
  renameOwnShelf,
  takeFromOwnShelf,
} from "./own-shelves.ts";
import { hasBook } from "./has-book.ts";
import { readRecords } from "./shelf-store.ts";

/** A library with three new books. */
async function start() {
  const storage = createMemoryStorage();
  const context = {
    bodyOf: (port: unknown) => (port === storagePort ? storage : undefined),
  } as unknown as ModuleContext;
  for (const id of ["a", "b", "c"]) {
    const book = { title: id, authors: [], addedAt: 1, isOnShelf: true, isFinished: false };
    valueOf(await storage.change(BOOK, id, () => book));
  }
  const read = async () => {
    const found = await readRecords(storage);
    if (found === undefined) throw new Error("The storage refused to read the shelf.");
    return arrangeShelf(found.records);
  };
  /** Each shelf as its name and its books. */
  const shelves = async (): Promise<readonly string[]> =>
    (await read()).ownShelves.map(({ name, books }) =>
      [`${name}:`, ...books.map(({ id }) => id)].join(" "),
    );
  const make = async (name: string, bookId: string): Promise<string> =>
    valueOf(await makeOwnShelf(context, name, bookId)).shelfId;
  return { storage, context, read, shelves, make };
}

describe("the shelves that a reader makes", () => {
  it("begin with a book, and a book can stand on several", async () => {
    const { context, shelves, make, read } = await start();
    const sea = await make(" За морето ", "a");
    await make("Любими", "a");
    await putOnOwnShelf(context, sea, "b");
    expect((await shelves()).toSorted()).toEqual(["За морето: b a", "Любими: a"]);
    const placed = listBooks(await read()).filter(({ isOnOwnShelf }) => isOnOwnShelf);
    expect(placed.map(({ id }) => id).toSorted()).toEqual(["a", "b"]);
  });

  it("are never two with one name", async () => {
    const { context, shelves, make } = await start();
    const sea = await make("За морето", "a");
    expect(await make("за морето", "b")).toBe(sea);
    const others = await make("Любими", "c");
    expect(await renameOwnShelf(context, others, "ЗА МОРЕТО")).toBe("taken");
    expect(await renameOwnShelf(context, others, "любими")).toBeUndefined();
    expect((await shelves()).toSorted()).toEqual(["За морето: b a", "любими: c"]);
  });

  it("give a book back, and take it again where it stood", async () => {
    const { context, shelves, make } = await start();
    const sea = await make("За морето", "a");
    await putOnOwnShelf(context, sea, "b");
    await putOnOwnShelf(context, sea, "c");
    await takeFromOwnShelf(context, sea, "b");
    expect(await shelves()).toEqual(["За морето: c a"]);
    await putOnOwnShelf(context, sea, "b", 1);
    expect(await shelves()).toEqual(["За морето: c b a"]);
  });

  it("go without their books, and come back whole", async () => {
    const { context, shelves, make, read } = await start();
    const sea = await make("За морето", "a");
    expect(await hasBook(sea, context)).toBe(true);
    const removed = valueOf(await removeOwnShelf(context, sea));
    expect(await shelves()).toEqual([]);
    expect(await hasBook(sea, context)).toBe(false);
    expect(listBooks(await read())).toHaveLength(3);
    if (removed === undefined) throw new Error("The shelf was not returned.");
    await bringShelfBack(context, removed);
    expect(await shelves()).toEqual(["За морето: a"]);
  });

  it("show the book that is being read too, and pass over one that is not there", async () => {
    const { storage, context, shelves, make, read } = await start();
    const sea = await make("За морето", "a");
    await putOnOwnShelf(context, sea, "gone");
    const edition = { bookId: "a", medium: "text", format: "epub" } as const;
    valueOf(await storage.change(EDITION, "a", () => edition));
    const around = { before: "", after: "" };
    const locator = { chapter: 0, charactersBefore: 1, countingRule: 1, around, progress: 0 };
    valueOf(await storage.change(PLACE, "a", () => ({ movedAt: 5, locator })));
    expect((await read()).toContinue?.id).toBe("a");
    expect(await shelves()).toEqual(["За морето: a"]);
  });
});
