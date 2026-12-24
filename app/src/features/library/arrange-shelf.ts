// From the records of the storage to what the shelf shows, and in which order. It only calculates.
import type { Edition, Stored } from "@app/core/contracts";
import { type Book, shelfByLastUse } from "@app/core/library";
import type { Place } from "@app/core/locator";
import { measureLeft } from "@app/core/sessions";

/** How far the reader is in a book. */
export type Reading =
  | { readonly state: "new" }
  | {
      readonly state: "started";
      /** From 1 to 99. Missing while nobody has counted the text of the book: the shelf shows no guess. */
      readonly percent?: number | undefined;
    }
  | { readonly state: "finished" };

/** One book as the shelf draws it. */
export interface ShelfBook extends Pick<Book, "title" | "authors" | "language"> {
  readonly id: string;
  /** Missing when the file has none: the shelf then draws one from the title. */
  readonly cover: Edition["cover"];
  readonly reading: Reading;
}

/** Returns what a book is called in full: its title and its authors. */
export const fullNameOf = ({ title, authors }: Pick<ShelfBook, "title" | "authors">): string =>
  [title, ...authors].join(", ");

/** The books of the reader in the order of the screen. Each stands in it once. */
export interface Shelf {
  /** The one read last, unless it is finished. Missing while no book has been begun. */
  readonly toContinue: ShelfBook | undefined;
  /** All others, the one used last first. To add a book is to use it. */
  readonly others: readonly ShelfBook[];
}

/** The three kinds of record behind the shelf, as the storage lists them. */
export interface ShelfRecords {
  readonly books: readonly Stored<Book>[];
  readonly editions: readonly Stored<Edition>[];
  readonly places: readonly Stored<Place>[];
}

/** Where the reader was last in a book, and in which of its editions. */
interface LastPlace {
  readonly edition: Edition;
  readonly place: Place;
}

/** Arranges the books that are on the shelf. */
export function arrangeShelf({ books, editions, places }: ShelfRecords): Shelf {
  const editionsOfBook = Map.groupBy(editions, ({ bookId }) => bookId);
  const lastPlaceOfBook = findLastPlaces(editions, places);
  const movedAt = ({ id }: Stored<Book>): number | undefined =>
    lastPlaceOfBook.get(id)?.place.movedAt;

  const inOrder = shelfByLastUse(books, movedAt);
  // Not simply the first one: a book that was taken off and added again stands in front, but was read long ago.
  const [continued] = inOrder
    .filter((book) => !book.isFinished && movedAt(book) !== undefined)
    .toSorted((a, b) => (movedAt(b) ?? 0) - (movedAt(a) ?? 0));

  const describe = (book: Stored<Book>): ShelfBook => ({
    id: book.id,
    title: book.title,
    authors: book.authors,
    language: book.language,
    cover: editionsOfBook.get(book.id)?.find(({ cover }) => cover !== undefined)?.cover,
    reading: describeReading(book, lastPlaceOfBook.get(book.id)),
  });
  return {
    toContinue: continued && describe(continued),
    others: inOrder.filter((book) => book !== continued).map(describe),
  };
}

/**
 * Returns the shelf with the very objects of the shelf before it for all books of which nothing has changed. `arrangeShelf`
 * describes every book anew, and that comes with each page that is turned: by its object a component knows that it has
 * nothing to draw again, or 500 books would be drawn for the one that moved.
 */
export function keepUnchanged({ toContinue, others }: Shelf, before: Shelf): Shelf {
  const known = new Map(listBooks(before).map((book) => [book.id, book]));
  const keep = (book: ShelfBook): ShelfBook => {
    const old = known.get(book.id);
    return old !== undefined && isSame(old, book) ? old : book;
  };
  return { toContinue: toContinue && keep(toContinue), others: others.map(keep) };
}

const listBooks = ({ toContinue, others }: Shelf): readonly ShelfBook[] =>
  toContinue === undefined ? others : [toContinue, ...others];

/** Compares all that `describe` has written, as text: nobody can forget a field that a book gets later. */
const isSame = (one: ShelfBook, other: ShelfBook): boolean =>
  JSON.stringify(one) === JSON.stringify(other);

/** Finds the newest place of each book by its id. A text and a recording of one book have a place each. */
function findLastPlaces(
  editions: ShelfRecords["editions"],
  places: ShelfRecords["places"],
): ReadonlyMap<string, LastPlace> {
  const editionById = new Map(editions.map((edition) => [edition.id, edition]));
  const lastPlaces = new Map<string, LastPlace>();
  for (const place of places) {
    const edition = editionById.get(place.id);
    if (edition === undefined) continue; // because without its edition nobody knows whose place it is
    const known = lastPlaces.get(edition.bookId);
    if (known === undefined || known.place.movedAt < place.movedAt) {
      lastPlaces.set(edition.bookId, { edition, place });
    }
  }
  return lastPlaces;
}

function describeReading({ isFinished }: Book, last: LastPlace | undefined): Reading {
  if (isFinished) return { state: "finished" };
  if (last === undefined) return { state: "new" };
  return { state: "started", percent: measurePercent(last) };
}

/** Returns how much of an edition lies before a place, or `undefined` when nobody has counted its text. */
function measurePercent({ edition: { outline }, place }: LastPlace): number | undefined {
  const left = measureLeft(outline, place.locator)?.book.characters;
  const all = outline?.chapters.reduce((sum, { characters }) => sum + characters, 0) ?? 0;
  if (left === undefined || all === 0) return undefined;
  // 0 would say that it is not begun, and 100 that it is finished; both are said in words.
  return Math.min(Math.max(Math.floor(((all - left) * 100) / all), 1), 99);
}
