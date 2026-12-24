// All that was ever read, from the storage: what `core.metrics` calculates with.
import { EARLIER_GROWTH, EARLIER_GROWTH_ID, NO_GROWTH } from "@app/core/companion";
import type { Failure } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { ReadingRecords } from "@app/core/metrics";
import { FACT, SESSION } from "@app/core/sessions";
import type { StoragePort } from "@app/platform/storage";

/** What is known of the reading now. */
export type ReadingView =
  | { readonly state: "reading" }
  /** The storage gives nothing. An empty calendar would be untrue then. */
  | { readonly state: "unreadable"; readonly failure: Failure }
  | {
      readonly state: "read";
      readonly records: ReadingRecords;
      /** Why something is missing in the numbers. */
      readonly failure: Failure | undefined;
    };

/**
 * Reads everything anew.
 *
 * @param today - The reader's day at this moment, YYYY-MM-DD.
 */
export async function readRecords(storage: StoragePort, today: string): Promise<ReadingView> {
  const [sessions, facts, books, editions, places, growth] = await Promise.all([
    storage.list(SESSION),
    storage.list(FACT),
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(PLACE),
    storage.read(EARLIER_GROWTH, EARLIER_GROWTH_ID),
  ]);
  if (!sessions.ok) return { state: "unreadable", failure: sessions.error };
  if (!facts.ok) return { state: "unreadable", failure: facts.error };
  if (!books.ok) return { state: "unreadable", failure: books.error };
  if (!editions.ok) return { state: "unreadable", failure: editions.error };
  if (!places.ok) return { state: "unreadable", failure: places.error };
  const unread = [sessions, facts].flatMap(({ value }) => value.unread);
  return {
    state: "read",
    records: {
      sessions: sessions.value.records,
      facts: facts.value.records,
      books: books.value.records,
      editions: editions.value.records,
      places: places.value.records,
      earlierGrowth: (growth.ok ? growth.value : undefined) ?? NO_GROWTH,
      today,
    },
    failure: unread[0]?.error,
  };
}
