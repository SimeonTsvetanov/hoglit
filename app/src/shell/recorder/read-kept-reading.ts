// All that was ever read, from the storage: what `core.metrics` calculates with.
import { EARLIER_GROWTH, EARLIER_GROWTH_ID, NO_GROWTH } from "@app/core/companion";
import type { Failure } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { ReadingRecords } from "@app/core/metrics";
import { BOOK_NUMBER, FACT, SESSION, withKnownBooks } from "@app/core/sessions";
import type { StoragePort } from "@app/platform/storage";

/** All that was ever read, or why the storage gives nothing: an empty calendar would be untrue then. */
export type KeptReading =
  | { readonly state: "unreadable"; readonly failure: Failure }
  | {
      readonly state: "read";
      readonly records: ReadingRecords;
      /** Why something is missing in the numbers. */
      readonly failure: Failure | undefined;
    };

/**
 * Reads everything that a screen with numbers needs. Reading that goes on now is not in it: it counts once the book is closed.
 *
 * @param today - The reader's day at this moment, YYYY-MM-DD.
 */
export async function readKeptReading(storage: StoragePort, today: string): Promise<KeptReading> {
  const [sessions, facts, books, editions, places, growth, numbers] = await Promise.all([
    storage.list(SESSION),
    storage.list(FACT),
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(PLACE),
    storage.read(EARLIER_GROWTH, EARLIER_GROWTH_ID),
    storage.list(BOOK_NUMBER),
  ]);
  if (!sessions.ok) return { state: "unreadable", failure: sessions.error };
  if (!facts.ok) return { state: "unreadable", failure: facts.error };
  if (!books.ok) return { state: "unreadable", failure: books.error };
  if (!editions.ok) return { state: "unreadable", failure: editions.error };
  if (!places.ok) return { state: "unreadable", failure: places.error };
  // Without them the time is right all the same, and only the books of other devices have no name.
  const known = numbers.ok ? numbers.value.records : [];
  const unread = [sessions, facts].flatMap(({ value }) => value.unread);
  return {
    state: "read",
    records: withKnownBooks(
      {
        sessions: sessions.value.records,
        facts: facts.value.records,
        books: books.value.records,
        editions: editions.value.records,
        places: places.value.records,
        earlierGrowth: (growth.ok ? growth.value : undefined) ?? NO_GROWTH,
        today,
      },
      known,
    ),
    failure: unread[0]?.error ?? (growth.ok ? undefined : growth.error),
  };
}
