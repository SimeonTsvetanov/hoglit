// The books that were read to their end here, and how different they were.
import type { Session, Stored } from "../contracts/index.ts";
import { measure, type ReadingRecords } from "../metrics/index.ts";
import { honestSessions } from "./honest-time.ts";

/** Below that nobody has read even a short story. A book that was only marked as finished earns nothing. */
const LEAST_SECONDS = 5 * 60;

/** Counts the finished books, their authors and their languages. Books that were taken off the shelf count too. */
export function booksDone(
  records: ReadingRecords,
  honest: readonly Stored<Session>[],
): { books: number; authors: number; languages: number } {
  const bookOf = new Map(records.editions.map(({ id, bookId }) => [id, bookId]));
  const seconds = new Map<string, number>();
  for (const { editionId, activeSeconds } of honest) {
    const bookId = bookOf.get(editionId) ?? editionId;
    seconds.set(bookId, (seconds.get(bookId) ?? 0) + activeSeconds);
  }
  const read = [...seconds]
    .filter(([, sum]) => sum >= LEAST_SECONDS)
    .map(([bookId]) => bookId)
    .filter((bookId) => measure("books.finished", records, { bookId }) === 1);
  const books = records.books.filter(({ id }) => read.includes(id));
  return {
    books: read.length,
    authors: new Set(books.flatMap(({ authors }) => authors)).size,
    languages: new Set(books.flatMap(({ language }) => language?.split("-")[0] ?? [])).size,
  };
}

/** Counts the books that were really read to their end: one that was only marked as finished does not count. */
export const finishedBooks = (records: ReadingRecords): number =>
  booksDone(records, honestSessions(records.sessions)).books;
