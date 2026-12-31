// The shelf while it is drawn: read from the storage once, and again when an event says that something has changed.
import {
  createSubscribers,
  type Edition,
  type ErrorCode,
  type Failure,
  type Result,
  type Stored,
} from "@app/core/contracts";
import { BOOK, createShelfSearch, EDITION, OWN_SHELF, type ShelfSearch } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { RecordList, StoragePort } from "@app/platform/storage";
import { arrangeShelf, keepUnchanged, type Shelf, type ShelfRecords } from "./arrange-shelf.ts";

/** What is known of the shelf now. */
export type ShelfView =
  | { readonly state: "reading" }
  /** The storage gives nothing, so nobody may say that there are no books. */
  | { readonly state: "unreadable" }
  | {
      readonly state: "read";
      readonly shelf: Shelf;
      /** Finds the books that fit what the reader has typed. What it needs is prepared with the first question. */
      readonly find: ShelfSearch;
      /** Why some records cannot be shown, each reason once. */
      readonly failures: readonly Failure[];
    };

/** The view once the storage has answered. */
type ReadView = Extract<ShelfView, { readonly state: "read" }>;

/** The shelf of one screen. */
export interface ShelfStore {
  readonly current: () => ShelfView;
  readonly subscribe: (onChange: () => void) => () => void;
  /** Reads everything anew. Calls that come while it reads are answered by one more reading together. */
  readonly reload: () => Promise<void>;
  /** Reads the place of one edition anew, and nothing else: this comes with every page that is turned. */
  readonly reloadPlace: (editionId: string) => Promise<void>;
  /** Arranges what is known anew, without reading: a book was hidden, or shows again. */
  readonly rearrange: () => void;
}

/** The books that no shelf shows, although their records say that they stand there: the reader has just removed them. */
const hiddenBooks = new Set<string>();

const withoutHidden = (records: ShelfRecords): ShelfRecords => ({
  ...records,
  books: records.books.filter(({ id }) => !hiddenBooks.has(id)),
});

/** Arranges the records for the screen. What has not changed since the view before stays the same object. */
function viewOf(
  records: ShelfRecords,
  { before, ...rest }: Pick<ReadView, "find" | "failures"> & { readonly before: ShelfView },
): ReadView {
  const shelf = arrangeShelf(withoutHidden(records));
  const isFirst = before.state !== "read";
  return { state: "read", shelf: isFirst ? shelf : keepUnchanged(shelf, before.shelf), ...rest };
}

/** Creates the store. It has read nothing before the first `reload`. */
export function createShelfStore(storage: StoragePort): ShelfStore {
  let view: ShelfView = { state: "reading" };
  let records: ShelfRecords | undefined;
  let failures: readonly Failure[] = [];
  let underWay: Promise<void> | undefined;
  let isOutdated = false;
  const searchIn = keepSearch();
  const subscribers = createSubscribers(reportSubscriber);

  const show = (next: ShelfRecords): void => {
    records = next;
    view = viewOf(next, { before: view, find: searchIn(next.books), failures });
    subscribers.callAll();
  };

  const readAll = async (): Promise<void> => {
    const read = await readRecords(storage);
    if (read !== undefined) {
      failures = read.failures;
      show(read.records);
    } else if (records === undefined) {
      view = { state: "unreadable" };
      subscribers.callAll();
    } // else what is shown stays: it was true a moment ago, and an empty screen would frighten more
  };

  const readUntilFresh = async (): Promise<void> => {
    try {
      while (isOutdated) {
        isOutdated = false;
        await readAll();
      }
    } finally {
      // In the same step in which the loop ends: a call that came between the two would wait for a reading that is over.
      underWay = undefined;
    }
  };

  const reload = (): Promise<void> => {
    isOutdated = true;
    underWay ??= readUntilFresh();
    return underWay;
  };

  const reloadPlace = async (editionId: string): Promise<void> => {
    const [place, edition] = await Promise.all([
      storage.read(PLACE, editionId),
      storage.read(EDITION, editionId),
    ]);
    // While everything is being read, this place could be put into a list that is thrown away the next moment.
    if (underWay !== undefined || records === undefined) return reload();
    if (!isFound(place) || !isFound(edition)) return reload();
    show({
      ...records,
      places: replace(records.places, place.value),
      editions: replace<Edition>(records.editions, edition.value),
    });
  };

  const rearrange = (): void => {
    if (records !== undefined) show(records);
  };
  return { current: () => view, subscribe: subscribers.add, reload, reloadPlace, rearrange };
}

/**
 * Returns the search of a list of books, the same one until the list is another: a page that is turned changes no book. To
 * prepare it takes the most of its time, so that waits for the first question, and most openings of the shelf ask nothing.
 */
function keepSearch(): (books: ShelfRecords["books"]) => ShelfSearch {
  let known: ShelfRecords["books"] | undefined;
  let find: ShelfSearch = () => [];
  return (books) => {
    if (books === known) return find;
    known = books;
    let search: ShelfSearch | undefined;
    find = (typed) => {
      search ??= createShelfSearch(books);
      return search(typed);
    };
    return find;
  };
}

function reportSubscriber(cause: unknown): void {
  console.error("A function given to subscribe of the shelf failed. Repair it:", cause);
}

/** Reads all that the shelf is made of, or returns `undefined` when the storage refuses a part of it. */
export async function readRecords(
  storage: StoragePort,
): Promise<{ records: ShelfRecords; failures: readonly Failure[] } | undefined> {
  const [books, editions, places, ownShelves] = await Promise.all([
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(PLACE),
    storage.list(OWN_SHELF),
  ]);
  if (!books.ok || !editions.ok || !places.ok || !ownShelves.ok) return undefined;
  return {
    records: {
      books: books.value.records,
      editions: editions.value.records,
      places: places.value.records,
      ownShelves: ownShelves.value.records,
    },
    failures: collectFailures([books.value, editions.value, places.value, ownShelves.value]),
  };
}

function isFound<Value>(
  read: Result<Value | undefined>,
): read is { readonly ok: true; readonly value: Value } {
  return read.ok && read.value !== undefined;
}

/** Puts a record where the one with the same id stands, or at the end. The first edition with a cover gives it to the book. */
function replace<Fields>(
  records: readonly Stored<Fields>[],
  next: Stored<Fields>,
): readonly Stored<Fields>[] {
  const isKnown = records.some(({ id }) => id === next.id);
  return isKnown ? records.map((one) => (one.id === next.id ? next : one)) : [...records, next];
}

/** One failure for each reason: a hundred damaged records need one sentence. */
function collectFailures(lists: readonly RecordList<unknown>[]): readonly Failure[] {
  const byCode = new Map<ErrorCode, Failure>();
  for (const { error } of lists.flatMap(({ unread }) => unread)) byCode.set(error.code, error);
  return [...byCode.values()];
}

/** The shelves that are drawn now, one or none while the app starts, and how many components draw from each. */
const drawnShelves = new Map<ShelfStore, number>();

/** Lets a shelf hear of changes for as long as it is drawn. Returns the function that ends it. */
export function followChanges(shelf: ShelfStore): () => void {
  drawnShelves.set(shelf, (drawnShelves.get(shelf) ?? 0) + 1);
  return () => {
    const left = (drawnShelves.get(shelf) ?? 1) - 1;
    if (left === 0) drawnShelves.delete(shelf);
    else drawnShelves.set(shelf, left);
  };
}

/** Returns a shelf that is drawn already, so that a sheet above it has its books at once and reads nothing twice. */
export function findDrawnShelf(): ShelfStore | undefined {
  return drawnShelves.keys().next().value;
}

/** Tells every drawn shelf of a change, and waits until each has read it. */
export async function tellShelves(change: (shelf: ShelfStore) => Promise<void>): Promise<void> {
  await Promise.all([...drawnShelves.keys()].map(change));
}

/** Takes a book out of sight on every shelf, or shows it again. Nothing is stored. */
export function hideBook(bookId: string, isHidden: boolean): void {
  if (isHidden) hiddenBooks.add(bookId);
  else hiddenBooks.delete(bookId);
  for (const shelf of drawnShelves.keys()) shelf.rearrange();
}
