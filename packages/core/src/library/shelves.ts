// On which of the shelves a book stands, and the order of the wishes.
import type { Stored } from "../contracts/index.ts";
import type { Book, Wish } from "./records.ts";

/** The shelves of the reader. `"new"` is what nobody has put anywhere yet. */
export type ShelfName = "started" | "wanted" | "new" | "finished";

/**
 * Says where a book stands. Reading moves it by itself: a wish ends when the reader begins the book, because its place is newer
 * then, and begins again when they put it back among the wishes.
 *
 * @param lastReadAt - When the reader was last in the book, in milliseconds, or `undefined` when it was not opened yet.
 */
export function shelfOf(
  { isFinished, wish, paper }: Pick<Book, "isFinished" | "wish" | "paper">,
  lastReadAt: number | undefined,
): ShelfName {
  if (isFinished) return "finished";
  const begunAt = lastReadAt ?? paper?.startedAt;
  if (wish !== undefined && (begunAt === undefined || wish.since >= begunAt)) return "wanted";
  return begunAt === undefined ? "new" : "started";
}

/** What has a place among the wishes. */
interface Wished {
  readonly id: string;
  readonly wish?: Wish | undefined;
}

/** Sorts by the place that the reader has given; of two with the same one the older wish comes first. */
export const inOrderOfWishes = <Book extends Wished>(books: readonly Book[]): readonly Book[] =>
  books.toSorted(
    (a, b) =>
      (a.wish?.place ?? 0) - (b.wish?.place ?? 0) || (a.wish?.since ?? 0) - (b.wish?.since ?? 0),
  );

/** Returns the place behind all wishes. Books that are not wanted any more keep theirs, and do no harm. */
export function placeAtEnd(books: readonly Stored<Book>[]): number {
  return Math.max(-1, ...books.map(({ wish }) => wish?.place ?? -1)) + 1;
}

/**
 * Moves one wish within the list and returns the new places of all, from 0 on.
 *
 * @param wishes - In their order, as {@link inOrderOfWishes} returns them.
 * @param to - Where it goes; outside the list it goes to the nearer end.
 */
export function moveWish(
  wishes: readonly Wished[],
  id: string,
  to: number,
): ReadonlyMap<string, number> {
  const others = wishes.map((one) => one.id).filter((one) => one !== id);
  const at = Math.min(Math.max(to, 0), others.length);
  return new Map(others.toSpliced(at, 0, id).map((one, place) => [one, place]));
}
