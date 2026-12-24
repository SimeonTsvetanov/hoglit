import type { Edition, Failure } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { StoragePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import { createShelfStore, type ShelfStore } from "./shelf-store.ts";

const BOOK_FIELDS = { authors: [], isOnShelf: true, isFinished: false };
const LOCATOR = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

async function putBook(storage: StoragePort, id: string, addedAt: number): Promise<void> {
  valueOf(await storage.change(BOOK, id, () => ({ ...BOOK_FIELDS, title: id, addedAt })));
  await putEdition(storage, id, { bookId: id });
}

async function putEdition(
  storage: StoragePort,
  id: string,
  fields: Partial<Edition> & Pick<Edition, "bookId">,
): Promise<void> {
  const edition = { medium: "text", format: "epub", ...fields } as const;
  valueOf(await storage.change(EDITION, id, () => edition));
}

const readAt = async (storage: StoragePort, id: string, movedAt: number): Promise<void> => {
  valueOf(await storage.change(PLACE, id, () => ({ locator: LOCATOR, movedAt })));
};

/** What the shelf shows: the book to continue first. */
function titlesOn(shelf: ShelfStore): readonly string[] {
  const view = shelf.current();
  if (view.state !== "read") throw new Error(`The shelf is ${view.state}.`);
  const { toContinue, others } = view.shelf;
  return [toContinue?.title ?? "nothing", ...others.map(({ title }) => title)];
}

/** A storage that counts its lists, refuses while it is told to, and hands a list over only after `slowness`. */
function watch(storage: StoragePort) {
  const watched = {
    lists: 0,
    refusal: undefined as Failure | undefined,
    slowness: Promise.resolve<undefined>(undefined),
  };
  const list: StoragePort["list"] = async (kind) => {
    watched.lists += 1;
    const { refusal, slowness } = watched;
    if (refusal !== undefined) return { ok: false, error: refusal };
    const answer = await storage.list(kind);
    await slowness;
    return answer;
  };
  return { watched, storage: { ...storage, list } };
}

async function openShelf() {
  const inner = createMemoryStorage();
  await putBook(inner, "Alice", 1);
  await putBook(inner, "Walden", 2);
  const { watched, storage } = watch(inner);
  const shelf = createShelfStore(storage);
  return { inner, watched, shelf };
}

describe("the shelf", () => {
  it("says that it is being read, and then what there is", async () => {
    const { shelf } = await openShelf();
    expect(shelf.current()).toEqual({ state: "reading" });
    await shelf.reload();
    expect(titlesOn(shelf)).toEqual(["nothing", "Walden", "Alice"]);
  });

  it("moves a book by reading its place alone", async () => {
    const { inner, watched, shelf } = await openShelf();
    await shelf.reload();
    watched.lists = 0;
    await readAt(inner, "Alice", 50);
    await shelf.reloadPlace("Alice");
    expect(titlesOn(shelf)).toEqual(["Alice", "Walden"]);
    await readAt(inner, "Walden", 60);
    await shelf.reloadPlace("Walden");
    expect(titlesOn(shelf)).toEqual(["Walden", "Alice"]);
    expect(watched.lists).toBe(0);
  });

  it("reads all when the moved place cannot be found", async () => {
    const { inner, shelf } = await openShelf();
    await shelf.reload();
    await putBook(inner, "Magi", 3);
    await shelf.reloadPlace("Magi");
    expect(titlesOn(shelf)).toEqual(["nothing", "Magi", "Walden", "Alice"]);
  });

  it("does not lose a place that moves while everything is being read", async () => {
    const { inner, watched, shelf } = await openShelf();
    await shelf.reload();
    const { promise, resolve } = Promise.withResolvers<undefined>();
    watched.slowness = promise;
    const reading = shelf.reload(); // its lists are made now and arrive after the place has moved
    await readAt(inner, "Alice", 50);
    const moving = shelf.reloadPlace("Alice");
    await inner.list(PLACE);
    resolve(undefined);
    await Promise.all([moving, reading]);
    expect(titlesOn(shelf)).toEqual(["Alice", "Walden"]);
  });

  it("shows the per cent as soon as the edition of the moved place has been counted", async () => {
    const { inner, shelf } = await openShelf();
    await shelf.reload();
    const chapters = [{ characters: 1000, words: 200 }];
    const outline = { countingRule: 1, chapters, contents: [] };
    await putEdition(inner, "Alice", { bookId: "Alice", outline });
    await readAt(inner, "Alice", 50);
    await shelf.reloadPlace("Alice");
    expect(shelf.current()).toMatchObject({ shelf: { toContinue: { reading: { percent: 1 } } } });
  });

  it("leaves every other book the very same object, so that only one is drawn again", async () => {
    const { inner, shelf } = await openShelf();
    const othersNow = () => {
      const view = shelf.current();
      return view.state === "read" ? view.shelf.others : [];
    };
    await readAt(inner, "Alice", 50);
    await shelf.reload();
    const [walden] = othersNow();
    await readAt(inner, "Alice", 60);
    await shelf.reloadPlace("Alice");
    expect(walden).toBeDefined();
    expect(othersNow()[0]).toBe(walden);
  });

  it("does not change the cover of a book with two editions when one of them is read", async () => {
    const { inner, shelf } = await openShelf();
    const coverOf = (fingerprint: string) => ({ fingerprint, mediaType: "image/png" });
    await putEdition(inner, "Alice", { bookId: "Alice", cover: coverOf("text") });
    await putEdition(inner, "Alice, sound", { bookId: "Alice", cover: coverOf("sound") });
    await readAt(inner, "Alice", 50);
    await shelf.reload();
    const shown = { shelf: { toContinue: { cover: coverOf("text") } } };
    expect(shelf.current()).toMatchObject(shown);
    await shelf.reloadPlace("Alice");
    expect(shelf.current()).toMatchObject(shown);
  });

  // A reading ends some steps after it has shown what it read. Whichever of them a call meets, it must not be lost.
  it.each([0, 1, 2, 3, 4, 5])(
    "reads again for a call %i steps after it was drawn",
    async (steps) => {
      const { watched, shelf } = await openShelf();
      const callLater = async (): Promise<void> => {
        for (let step = 0; step < steps; step += 1) await Promise.resolve();
        await shelf.reload();
      };
      const called = new Promise<void>((resolve) => {
        const end = shelf.subscribe(() => {
          end();
          resolve(callLater());
        });
      });
      await shelf.reload();
      await called;
      expect(watched.lists).toBe(2 * 3);
    },
  );

  it("answers many calls with one more reading", async () => {
    const { inner, watched, shelf } = await openShelf();
    const adding = putBook(inner, "Magi", 3);
    await Promise.all([shelf.reload(), adding, ...Array.from({ length: 20 }, shelf.reload)]);
    expect(titlesOn(shelf)).toContain("Magi");
    expect(watched.lists).toBe(2 * 3);
  });
});

describe("a storage that refuses", () => {
  const refusal: Failure = { code: "STORAGE_BLOCKED" };

  it("is not taken for an empty shelf", async () => {
    const { watched, shelf } = await openShelf();
    watched.refusal = refusal;
    await shelf.reload();
    expect(shelf.current()).toEqual({ state: "unreadable" });
  });

  it("does not take away what is shown already", async () => {
    const { watched, shelf } = await openShelf();
    await shelf.reload();
    watched.refusal = refusal;
    await shelf.reload();
    expect(titlesOn(shelf)).toEqual(["nothing", "Walden", "Alice"]);
  });
});

it("names each reason once why records are not shown", async () => {
  const cells = new Map<string, string>();
  const storage = createMemoryStorage({ cells });
  await putBook(storage, "Alice", 1);
  await putBook(storage, "Walden", 2);
  await putBook(storage, "Magi", 3);
  for (const key of cells.keys()) {
    if (/:book:(Alice|Walden)$/.test(key)) cells.set(key, "{");
  }
  const shelf = createShelfStore(storage);
  await shelf.reload();
  expect(titlesOn(shelf)).toEqual(["nothing", "Magi"]);
  expect(shelf.current()).toMatchObject({ failures: [{ code: "RECORD_DAMAGED" }] });
});

it.each(["edition", "place"])("names a damaged %s too", async (kind) => {
  const cells = new Map<string, string>();
  const storage = createMemoryStorage({ cells });
  await putBook(storage, "Alice", 1);
  await readAt(storage, "Alice", 50);
  for (const key of cells.keys()) if (key.includes(`:${kind}:`)) cells.set(key, "{");
  const shelf = createShelfStore(storage);
  await shelf.reload();
  expect(shelf.current()).toMatchObject({ failures: [{ code: "RECORD_DAMAGED" }] });
});
