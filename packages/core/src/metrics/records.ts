// What every number is calculated from: the stored records, as the storage lists them.
import type { Growth } from "../companion/index.ts";
import type { Edition, Session, Stored } from "../contracts/index.ts";
import type { Book } from "../library/index.ts";
import type { Place } from "../locator/index.ts";
import { type Fact, isByHand } from "../sessions/index.ts";
import type { Days } from "./calendar.ts";

/** All that the storage keeps about reading. Whoever asks for a number reads the lists; this module reads nothing itself. */
export interface ReadingRecords {
  readonly sessions: readonly Stored<Session>[];
  readonly facts: readonly Stored<Fact>[];
  readonly books: readonly Stored<Book>[];
  readonly editions: readonly Stored<Edition>[];
  readonly places: readonly Stored<Place>[];
  /** What deleted sessions had earned, or `NO_GROWTH`. */
  readonly earlierGrowth: Growth;
  /** The day that the reader has now, YYYY-MM-DD. */
  readonly today: string;
}

/** What a number is asked about. Nothing chosen: everything that was ever read. */
export interface Selection {
  /** Only what was read on these days. */
  readonly days?: Days | undefined;
  /** Only this book, in all its editions. */
  readonly bookId?: string | undefined;
}

/** Leaves only the records of the chosen days and of the chosen book. */
export function selectRecords(
  records: ReadingRecords,
  { days, bookId }: Selection,
): ReadingRecords {
  const ofDays = days === undefined ? records : onDays(records, days);
  return bookId === undefined ? ofDays : ofBook(ofDays, bookId);
}

function onDays(records: ReadingRecords, { from, to }: Days): ReadingRecords {
  const isInside = ({ day }: { readonly day: string }): boolean => from <= day && day <= to;
  return {
    ...records,
    sessions: records.sessions.filter(isInside),
    facts: records.facts.filter(isInside),
  };
}

function ofBook(records: ReadingRecords, bookId: string): ReadingRecords {
  const editions = records.editions.filter((edition) => edition.bookId === bookId);
  const ids = new Set(editions.map(({ id }) => id));
  return {
    ...records,
    sessions: records.sessions.filter(({ editionId }) => ids.has(editionId)),
    facts: records.facts.filter(({ details }) => details["bookId"] === bookId),
    books: records.books.filter(({ id }) => id === bookId),
    editions,
    places: records.places.filter(({ id }) => ids.has(id)),
  };
}

/**
 * Lists the books that a session was in, each once. A session whose edition nobody knows counts for that
 * edition, and time that was written down by hand for none.
 */
export function booksReadIn({ sessions, editions }: ReadingRecords): ReadonlySet<string> {
  const bookOf = new Map(editions.map(({ id, bookId }) => [id, bookId]));
  const ofBooks = sessions.filter((session) => !isByHand(session));
  return new Set(ofBooks.map(({ editionId }) => bookOf.get(editionId) ?? editionId));
}

/**
 * Lists the books that were read to their end, each once, by the facts that say so. Not one that the reader has marked as not
 * finished since: a book that is no longer known counts by its fact alone.
 */
export function booksFinishedIn({ facts, books }: ReadingRecords): ReadonlySet<string> {
  const unfinished = new Set(books.filter(({ isFinished }) => !isFinished).map(({ id }) => id));
  return new Set(
    facts
      .filter(({ what }) => what === "book.finished")
      .map(({ details }) => details["bookId"])
      .filter((bookId) => typeof bookId === "string")
      .filter((bookId) => !unfinished.has(bookId)),
  );
}
