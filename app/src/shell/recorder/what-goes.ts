// What "Delete my reading history" deletes and what it leaves. The table that this file follows, and the reason of each line:
// docs/adr/001-what-a-reader-keeps.md, "What stays when something is deleted". What it leaves alone is not named here:
// app/test/deleted-history.test.ts asks about every kind that the app can store.
import {
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
  type EarlierGrowth,
  growthOf,
  NO_GROWTH,
} from "@app/core/companion";
import type { Session, Stored } from "@app/core/contracts";
import {
  BOOK,
  EDITION,
  PLAYBACK_SPEED,
  READER_SETTINGS_ID,
  READING_SETTINGS,
  RECORDING_SOUND,
} from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { BOOK_NUMBER, FACT, OPEN_SESSION, type RecordedEvent, SESSION } from "@app/core/sessions";
import type { ErasedRecords, Erasure, StorageView, RecordList } from "@app/platform/storage";

/**
 * The facts that say nothing about reading. The list names what stays and not what goes: whoever records a new event and
 * forgets this line deletes too much, and never keeps what a reader wanted gone.
 */
const STAYING_FACTS: ReadonlySet<string> = new Set([
  "companion.renamed",
  "look.changed",
] satisfies RecordedEvent[]);

/** Chooses from everything that is stored what goes, and adds up the growth that stays. */
export function chooseWhatGoes({ list }: StorageView): Erasure<EarlierGrowth> {
  const sessions = list(SESSION);
  const openSessions = list(OPEN_SESSION);
  const facts = list(FACT);
  const gone: ErasedRecords[] = [
    { kind: SESSION, ids: idsOf(sessions) },
    { kind: OPEN_SESSION, ids: idsOf(openSessions) },
    {
      kind: FACT,
      ids: idsOf({
        ...facts,
        records: facts.records.filter(({ what }) => !STAYING_FACTS.has(what)),
      }),
    },
    // A book has one only when something about it went to the server.
    { kind: BOOK_NUMBER, ids: idsOf(list(BOOK_NUMBER)) },
    ...chooseTakenBooks({ list }),
  ];
  // The damaged one is not in the list. Its growth is lost already, and that must not keep the history.
  const earlier = list(EARLIER_GROWTH).records.find(({ id }) => id === EARLIER_GROWTH_ID);
  const all = eachOnce(openSessions.records, sessions.records);
  const growth = growthOf(all, earlier ?? NO_GROWTH);
  // Who has never read for a minute has nothing to keep: a record of zeros would only show that somebody has deleted.
  if (growth.days === 0) return { gone };
  // A backup can still have them. Their ids are random and tell nothing else.
  const counted = [...(earlier?.counted ?? []), ...all.map(({ id }) => id)];
  return {
    gone,
    stays: { kind: EARLIER_GROWTH, id: EARLIER_GROWTH_ID, fields: { ...growth, counted } },
  };
}

/**
 * Everything but the books on the shelf: the title and the places of one that was taken off earlier say what was read. An
 * edition or a place that belongs to no book goes too, because no later deletion would find it either.
 */
function chooseTakenBooks({ list }: StorageView): readonly ErasedRecords[] {
  const [books, editions, places] = [list(BOOK), list(EDITION), list(PLACE)];
  const taken = new Set(books.records.filter(({ isOnShelf }) => !isOnShelf).map(({ id }) => id));
  // With the books that cannot be read: nobody can tell whether they are on the shelf.
  const staying = new Set(idsOf(books).filter((id) => !taken.has(id)));
  const stayingEditions = new Set(
    [
      ...editions.records.filter(({ bookId }) => staying.has(bookId)),
      // One that cannot be read does not say which book it belongs to. Mostly it has the id of the book that began with it;
      // any other may belong to a book on the shelf, as long as there is one.
      ...editions.unread.filter(({ id }) => staying.size > 0 && !taken.has(id)),
    ].map(({ id }) => id),
  );
  const withoutBook = (id: string): boolean => !stayingEditions.has(id);
  return [
    { kind: BOOK, ids: [...taken] },
    { kind: EDITION, ids: idsOf(editions).filter(withoutBook) },
    // A place has the id of its edition, as the speed and the sound of a recording have.
    { kind: PLACE, ids: idsOf(places).filter(withoutBook) },
    { kind: PLAYBACK_SPEED, ids: idsOf(list(PLAYBACK_SPEED)).filter(withoutBook) },
    { kind: RECORDING_SOUND, ids: idsOf(list(RECORDING_SOUND)).filter(withoutBook) },
    // That a book has such a record says that it was opened. What the reader chose for every book names none.
    {
      kind: READING_SETTINGS,
      ids: idsOf(list(READING_SETTINGS)).filter(
        (id) => id !== READER_SETTINGS_ID && !staying.has(id),
      ),
    },
  ];
}

/** The ids of a list, also of what cannot be read: a history that a newer app has written, or a damaged one, goes too. */
function idsOf({ records, unread }: RecordList<unknown>): readonly string[] {
  return [...records, ...unread].map(({ id }) => id);
}

/**
 * All sessions, each once. One that lies there both open and closed counts as closed: a `Map` keeps the last of two with one
 * id, so the closed ones come last.
 */
function eachOnce(
  open: readonly Stored<Session>[],
  closed: readonly Stored<Session>[],
): readonly Stored<Session>[] {
  return [...new Map([...open, ...closed].map((session) => [session.id, session])).values()];
}
