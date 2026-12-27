// What becomes of the list of books that a version before 0.45 has shared.
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID } from "@app/core/sync";
import type { StoragePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { expect, it } from "vitest";
import { takeBookListBack } from "./book-list.ts";

const OF_THE_PHONE = "a".repeat(64);
const OF_THE_TABLET = "b".repeat(64);

/** A tablet with one book of its own, and one that the phone has shared: it has no file here. */
async function turnOnTablet(answer?: { readonly isKept: boolean }): Promise<StoragePort> {
  const storage = createMemoryStorage({ cells: new Map() });
  for (const id of [OF_THE_PHONE, OF_THE_TABLET]) {
    const book = { title: id, authors: [], isOnShelf: true, isFinished: false, addedAt: 1 };
    valueOf(await storage.change(BOOK, id, () => book));
    valueOf(
      await storage.change(
        EDITION,
        id,
        () => ({ bookId: id, medium: "text", format: "epub" }) as const,
      ),
    );
  }
  valueOf(await storage.change(FILE, OF_THE_TABLET, () => ({ bytes: 9 })));
  if (answer !== undefined) {
    const { isKept } = answer;
    valueOf(
      await storage.change(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID, () => ({
        isKept,
        at: 1,
        text: 1,
      })),
    );
  }
  return storage;
}

const shelfOf = async (storage: StoragePort): Promise<readonly string[]> =>
  valueOf(await storage.list(BOOK))
    .records.filter(({ isOnShelf }) => isOnShelf)
    .map(({ id }) => id);

it.each([true, false])(
  "takes the books of another device off the shelf and says no, whatever this device had heard last: %s",
  async (isKept) => {
    const storage = await turnOnTablet({ isKept });
    valueOf(await takeBookListBack(storage));
    expect(await shelfOf(storage)).toEqual([OF_THE_TABLET]);
    expect(valueOf(await storage.list(BOOK)).records).toHaveLength(2);
    expect(valueOf(await storage.read(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID))).toMatchObject({
      isKept: false,
      text: 2,
    });
  },
);

it("does it once: a book that comes without its file later, as from a backup, stays", async () => {
  const storage = await turnOnTablet({ isKept: true });
  valueOf(await takeBookListBack(storage));
  const again = { title: "x", authors: [], isOnShelf: true, isFinished: false, addedAt: 2 };
  valueOf(await storage.change(BOOK, OF_THE_PHONE, () => again));
  valueOf(await takeBookListBack(storage));
  expect(await shelfOf(storage)).toEqual([OF_THE_PHONE, OF_THE_TABLET]);
});

it("touches nothing of a reader who was never asked", async () => {
  const storage = await turnOnTablet();
  valueOf(await takeBookListBack(storage));
  expect(await shelfOf(storage)).toEqual([OF_THE_PHONE, OF_THE_TABLET]);
  expect(valueOf(await storage.read(BOOK_LIST_CHOICE, BOOK_LIST_CHOICE_ID))).toBeUndefined();
});
