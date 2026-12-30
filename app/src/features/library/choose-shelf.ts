// What a reader does with a book besides reading it: put it on a shelf, order the wishes, say what they think of it, add one of
// paper.
import type { Failure, ModuleContext, Result, Stored } from "@app/core/contracts";
import { type Book, BOOK, moveWish, type Opinion, placeAtEnd } from "@app/core/library";
import { storagePort } from "@app/platform/storage";
import type { ShelfBook } from "./arrange-shelf.ts";
import { goToStart, markFinished } from "./reading-state.ts";
import { tellShelves } from "./shelf-store.ts";

/** What every function here answers: why it was not kept, or nothing. */
type Refusal = Promise<Failure | undefined>;

/** Changes one book and draws the shelves anew. A book that another window has deleted is left alone. */
async function changeBook(
  { bodyOf }: ModuleContext,
  bookId: string,
  next: (now: Stored<Book>) => Book,
): Refusal {
  const storage = bodyOf(storagePort);
  const known = await storage.read(BOOK, bookId);
  if (!known.ok) return known.error;
  const book = known.value;
  if (book === undefined) return undefined;
  const kept = await storage.change(BOOK, bookId, (now = book) => next(now));
  if (!kept.ok) return kept.error;
  await tellShelves((shelf) => shelf.reload());
  return undefined;
}

/** Puts a book behind the last wish. One that was finished is wanted once more, and is not finished any longer. */
export async function wantBook(context: ModuleContext, bookId: string): Refusal {
  const books = await context.bodyOf(storagePort).list(BOOK);
  if (!books.ok) return books.error;
  const wish = { since: Date.now(), place: placeAtEnd(books.value.records) };
  return changeBook(context, bookId, (now) => ({
    ...now,
    wish,
    isFinished: false,
    finishedAt: undefined,
  }));
}

/** Takes a book out of the wishes. It goes back to where reading has put it. */
export const forgetWish = (context: ModuleContext, bookId: string): Refusal =>
  changeBook(context, bookId, (now) => ({ ...now, wish: undefined }));

/** Says of a book that the reader has begun it: one with a file gets a place at its beginning, unless it has one. */
export async function beginBook(context: ModuleContext, book: ShelfBook): Refusal {
  const { id, isPaper = false, reading } = book;
  const failure = await changeBook(context, id, (now) => ({
    ...now,
    wish: undefined,
    isFinished: false,
    finishedAt: undefined,
    ...(isPaper && { paper: { startedAt: now.paper?.startedAt ?? Date.now() } }),
  }));
  if (failure !== undefined || isPaper || reading.state === "started") return failure;
  // A finished book has its place still, which is its end: it is begun anew.
  const moved = await goToStart(context, book);
  return moved.ok ? undefined : moved.error;
}

/** Says of a book that it is finished. What follows from that hears the event. */
export const endBook = (context: ModuleContext, bookId: string): Refusal =>
  markFinished(context, bookId, true);

/** Keeps the new order after one wish was moved to another place in the list. */
export async function orderWishes(
  { bodyOf }: ModuleContext,
  wishes: readonly ShelfBook[],
  move: { readonly bookId: string; readonly to: number },
): Refusal {
  const storage = bodyOf(storagePort);
  const places = moveWish(wishes, move.bookId, move.to);
  for (const { id, wish } of wishes) {
    const place = places.get(id);
    if (wish === undefined || place === undefined || place === wish.place) continue;
    const known = await storage.read(BOOK, id);
    if (!known.ok) return known.error;
    const book = known.value;
    if (book?.wish === undefined) continue; // because another window has taken it out of the wishes
    const kept = await storage.change(BOOK, id, (now = book) => ({
      ...now,
      wish: { ...(now.wish ?? wish), place },
    }));
    if (!kept.ok) return kept.error;
  }
  await tellShelves((shelf) => shelf.reload());
  return undefined;
}

/** Keeps the paws and the sentence. What is empty is not kept at all. */
export function sayOpinion(
  context: ModuleContext,
  bookId: string,
  { paws, sentence = "" }: Opinion,
): Refusal {
  const words = sentence.trim();
  const opinion = {
    ...(paws !== undefined && { paws }),
    ...(words !== "" && { sentence: words }),
  };
  const isEmpty = Object.keys(opinion).length === 0;
  return changeBook(context, bookId, (now) => ({
    ...now,
    opinion: isEmpty ? undefined : opinion,
  }));
}

/** Adds a book of paper to the wishes. It has a title and nothing else, so nothing can open it. */
export async function addPaperBook(
  context: ModuleContext,
  title: string,
): Promise<Result<{ readonly bookId: string }>> {
  const storage = context.bodyOf(storagePort);
  const books = await storage.list(BOOK);
  if (!books.ok) return books;
  const bookId = crypto.randomUUID();
  const now = Date.now();
  const kept = await storage.change(BOOK, bookId, () => ({
    title: title.trim(),
    authors: [],
    addedAt: now,
    isOnShelf: true,
    isFinished: false,
    wish: { since: now, place: placeAtEnd(books.value.records) },
    paper: {},
  }));
  if (!kept.ok) return kept;
  await tellShelves((shelf) => shelf.reload());
  return { ok: true, value: { bookId } };
}
