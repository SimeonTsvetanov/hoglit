// Which books somebody had in hand on some days.
import type { Days } from "./calendar.ts";
import { type ReadingRecords, selectRecords } from "./records.ts";

/**
 * Lists the books of these days by their ids, the one with the most time first. A session whose edition nobody knows is left
 * out: it has no book that could be named.
 */
export function booksOn(records: ReadingRecords, days: Days): readonly string[] {
  const { sessions, editions } = selectRecords(records, { days });
  const bookOf = new Map(editions.map(({ id, bookId }) => [id, bookId]));
  const seconds = new Map<string, number>();
  for (const { editionId, activeSeconds } of sessions) {
    const bookId = bookOf.get(editionId);
    if (bookId === undefined) continue;
    seconds.set(bookId, (seconds.get(bookId) ?? 0) + activeSeconds);
  }
  return [...seconds]
    .toSorted(([one, most], [other, least]) => least - most || (one < other ? -1 : 1))
    .map(([bookId]) => bookId);
}
