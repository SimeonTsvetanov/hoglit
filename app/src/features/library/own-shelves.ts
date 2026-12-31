// What a reader does with the shelves of their own: make one, name it, put a book there, take it out, and remove the shelf. The
// books themselves stay what they are.
import type { Failure, ModuleContext, Result, Stored } from "@app/core/contracts";
import { findShelfNamed, OWN_SHELF, type OwnShelf, withBook, withoutBook } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import { tellShelves } from "./shelf-store.ts";

/** What most functions here answer: why it was not kept, or nothing. */
type Refusal = Promise<Failure | undefined>;

const drawAnew = (): Promise<void> => tellShelves((shelf) => shelf.reload());

/** Changes one shelf. One that another window has removed is left alone. */
async function changeShelf(
  { bodyOf }: ModuleContext,
  shelfId: string,
  next: (now: OwnShelf) => Partial<OwnShelf>,
): Refusal {
  const storage = bodyOf(storagePort);
  const known = await storage.read(OWN_SHELF, shelfId);
  if (!known.ok) return known.error;
  const shelf = known.value;
  if (shelf === undefined) return undefined;
  const kept = await storage.change(OWN_SHELF, shelfId, (now = shelf) => ({
    ...now,
    ...next(now),
  }));
  if (!kept.ok) return kept.error;
  await drawAnew();
  return undefined;
}

/** Puts a book on a shelf: in front, or behind so many others as `at` says. */
export const putOnOwnShelf = (
  context: ModuleContext,
  shelfId: string,
  bookId: string,
  at?: number,
): Refusal =>
  changeShelf(context, shelfId, ({ books }) => ({ books: withBook(books, bookId, at) }));

/** Takes a book out of a shelf. It stays in the library. */
export const takeFromOwnShelf = (
  context: ModuleContext,
  shelfId: string,
  bookId: string,
): Refusal => changeShelf(context, shelfId, ({ books }) => ({ books: withoutBook(books, bookId) }));

/**
 * Makes a shelf with one book on it, and returns its id. When there is one with that name already, the book goes there: that is
 * what the reader has asked for, and two shelves with one name could not be told apart.
 */
export async function makeOwnShelf(
  context: ModuleContext,
  name: string,
  bookId: string,
): Promise<Result<{ readonly shelfId: string }>> {
  const storage = context.bodyOf(storagePort);
  const shelves = await storage.list(OWN_SHELF);
  if (!shelves.ok) return shelves;
  const same = findShelfNamed(shelves.value.records, name);
  if (same !== undefined) {
    const refused = await putOnOwnShelf(context, same.id, bookId);
    return refused ? { ok: false, error: refused } : { ok: true, value: { shelfId: same.id } };
  }
  const shelfId = crypto.randomUUID();
  const made = { name: name.trim(), madeAt: Date.now(), books: [bookId] };
  const kept = await storage.change(OWN_SHELF, shelfId, () => made);
  if (!kept.ok) return kept;
  await drawAnew();
  return { ok: true, value: { shelfId } };
}

/** Gives a shelf another name, or answers `"taken"` when another one has it. */
export async function renameOwnShelf(
  context: ModuleContext,
  shelfId: string,
  name: string,
): Promise<Failure | "taken" | undefined> {
  const shelves = await context.bodyOf(storagePort).list(OWN_SHELF);
  if (!shelves.ok) return shelves.error;
  const others = shelves.value.records.filter(({ id }) => id !== shelfId);
  if (findShelfNamed(others, name) !== undefined) return "taken";
  return changeShelf(context, shelfId, () => ({ name: name.trim() }));
}

/** Removes a shelf, and none of its books. Returns it as it was, so that it can be brought back. */
export async function removeOwnShelf(
  { bodyOf }: ModuleContext,
  shelfId: string,
): Promise<Result<Stored<OwnShelf> | undefined>> {
  const storage = bodyOf(storagePort);
  const known = await storage.read(OWN_SHELF, shelfId);
  if (!known.ok) return known;
  const removed = await storage.remove(OWN_SHELF, shelfId);
  if (!removed.ok) return removed;
  await drawAnew();
  return known;
}

/** Brings a removed shelf back, with its name, its books and its place among the others. */
export async function bringShelfBack(
  { bodyOf }: ModuleContext,
  { id, name, madeAt, books }: Stored<OwnShelf>,
): Refusal {
  const kept = await bodyOf(storagePort).change(OWN_SHELF, id, () => ({ name, madeAt, books }));
  if (!kept.ok) return kept.error;
  await drawAnew();
  return undefined;
}
