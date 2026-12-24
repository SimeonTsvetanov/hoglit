// The two books that lie ready in the room: the one on the desk, and the one that the gramophone plays.
import type { Edition, Stored } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import type { ReadingRecords } from "@app/core/metrics";

/** A book that waits in the room. */
export interface ReadyBook extends Pick<Book, "title" | "authors"> {
  readonly id: string;
  /** Whether somebody was in it already. */
  readonly isBegun: boolean;
}

type Records = Pick<ReadingRecords, "books" | "editions" | "places">;

/** An edition of a book on the shelf, and when somebody was last in it. */
interface Candidate {
  readonly book: Stored<Book>;
  /** 0 for one that nobody has opened. */
  readonly movedAt: number;
}

/**
 * Finds the book of a medium that was open last and is not finished.
 *
 * @param canBeNew - Whether one that was only added will do when none was begun.
 * @returns `undefined` when there is none.
 */
export function lastBook(
  { books, editions, places }: Records,
  medium: Edition["medium"],
  canBeNew: boolean,
): ReadyBook | undefined {
  const movedAt = new Map(places.map((place) => [place.id, place.movedAt]));
  const onShelf = new Map(books.filter(({ isOnShelf }) => isOnShelf).map((one) => [one.id, one]));
  const candidates = editions
    .filter((edition) => edition.medium === medium)
    .flatMap((edition): readonly Candidate[] => {
      const book = onShelf.get(edition.bookId);
      if (book === undefined || book.isFinished) return [];
      const moved = movedAt.get(edition.id);
      if (moved === undefined && !canBeNew) return [];
      return [{ book, movedAt: moved ?? 0 }];
    })
    .toSorted((a, b) => b.movedAt - a.movedAt || b.book.addedAt - a.book.addedAt);
  const [last] = candidates;
  if (last === undefined) return undefined;
  const { id, title, authors } = last.book;
  return { id, title, authors, isBegun: last.movedAt > 0 };
}
