import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK } from "@app/core/library";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import { startRegistry } from "../../shell/registry/index.ts";
import { hasBook } from "./has-book.ts";
import { keepFinished, showNewBook } from "./hear-events.ts";
import { featureLibrary } from "./module.ts";
import { createShelfStore, followChanges } from "./shelf-store.ts";

const FIELDS = { title: "Walden", authors: [], addedAt: 1, isOnShelf: true, isFinished: false };

/**
 * The context of this module over a storage with one book. Its other needs are left out: nothing is drawn here.
 *
 * @param disturb - Changes what the module finds of the storage, such as a method that refuses.
 */
async function start(disturb: (storage: StoragePort) => Partial<StoragePort> = () => ({})) {
  const storage = createMemoryStorage();
  valueOf(await storage.change(BOOK, "walden", () => FIELDS));
  const registry = startRegistry({
    modules: [platformStorage, { ...featureLibrary, needs: ["platform.storage"], hears: {} }],
    bodies: [storagePort.bind({ ...storage, ...disturb(storage) })],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  });
  const context: ModuleContext = registry.contextOf("feature.library");
  const shelf = createShelfStore(storage);
  return { storage, context, shelf };
}

describe("a finished book", () => {
  it("is finished in its record and on the shelf that is drawn", async () => {
    const { storage, context, shelf } = await start();
    await shelf.reload();
    const end = followChanges(shelf);
    await keepFinished({ bookId: "walden" }, context);
    end();
    expect(valueOf(await storage.read(BOOK, "walden"))).toMatchObject({
      title: "Walden",
      isFinished: true,
    });
    expect(shelf.current()).toMatchObject({
      shelf: { others: [{ reading: { state: "finished" } }] },
    });
  });

  it("keeps what was changed in the record between reading and writing it", async () => {
    const { storage, context } = await start((inner) => ({
      read: async (kind, id) => {
        const known = await inner.read(kind, id);
        valueOf(await inner.change(BOOK, id, (now) => ({ ...FIELDS, ...now, title: "New title" })));
        return known;
      },
    }));
    await keepFinished({ bookId: "walden" }, context);
    expect(valueOf(await storage.read(BOOK, "walden"))).toMatchObject({
      title: "New title",
      isFinished: true,
    });
  });

  it.each(["read", "change"])(
    "is a mistake to write down when the storage refuses to %s",
    async (method) => {
      const refuse = () =>
        Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const);
      const { context } = await start(() => ({ [method]: refuse }));
      await expect(keepFinished({ bookId: "walden" }, context)).rejects.toMatchObject({
        cause: { code: "STORAGE_BLOCKED" },
      });
    },
  );

  it("is no reason to make up a record", async () => {
    const { storage, context } = await start();
    await expect(keepFinished({ bookId: "nobody" }, context)).rejects.toThrow(/still offers/);
    expect(valueOf(await storage.read(BOOK, "nobody"))).toBeUndefined();
  });
});

it("a shelf that is not drawn any more hears nothing", async () => {
  const { context, shelf } = await start();
  followChanges(shelf)();
  await showNewBook({ bookId: "walden" }, context);
  expect(shelf.current()).toEqual({ state: "reading" });
});

describe("app.has-book", () => {
  it("knows a book on the shelf from one that is not, or was taken off", async () => {
    const { storage, context } = await start();
    expect(await hasBook("walden", context)).toBe(true);
    expect(await hasBook("nobody", context)).toBe(false);
    const book = valueOf(await storage.read(BOOK, "walden"));
    if (book === undefined) throw new Error("The made-up book is gone.");
    valueOf(await storage.change(BOOK, "walden", () => ({ ...book, isOnShelf: false })));
    expect(await hasBook("walden", context)).toBe(false);
  });

  it("does not call a book missing whose record cannot be read", async () => {
    const { context } = await start();
    const refuse = () =>
      Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const);
    const storage = { ...createMemoryStorage(), read: refuse };
    // because it asks for no other port
    const bodyOf = (() => storage) as unknown as ModuleContext["bodyOf"];
    expect(await hasBook("walden", { ...context, bodyOf })).toBe(true);
  });
});
