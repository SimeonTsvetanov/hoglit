// From the records of the storage to what the shelf shows, and in which order. It only calculates.
import type { Edition, Stored } from "@app/core/contracts";
import {
  type Book,
  inOrderOfWishes,
  newestShelfFirst,
  type Opinion,
  type OwnShelf,
  shelfByLastUse,
  type ShelfName,
  shelfOf,
  type Wish,
} from "@app/core/library";
import type { Place } from "@app/core/locator";
import { measureBook, measureLeft } from "@app/core/sessions";

/** How far the reader is in a book. */
export type Reading =
  | { readonly state: "new" }
  | {
      readonly state: "started";
      /** From 1 to 99. Missing while nobody has counted the text of the book: the shelf shows no guess. */
      readonly percent?: number | undefined;
      /** How long a recording still plays from here at its own speed. Missing for a text. */
      readonly secondsLeft?: number | undefined;
    }
  | { readonly state: "finished" };

/** One book as the shelf draws it. */
export interface ShelfBook extends Pick<Book, "title" | "authors" | "language" | "addedAt"> {
  readonly id: string;
  /** Whether it is read or listened to: what the reader did last with it. */
  readonly medium: Edition["medium"];
  /** Missing when the file has none: the shelf then draws one from the title. */
  readonly cover: Edition["cover"];
  readonly reading: Reading;
  /** Where it stands. */
  readonly shelf: ShelfName;
  readonly wish?: Wish | undefined;
  readonly opinion?: Opinion | undefined;
  /** When it was finished, or last read when nobody has kept that. Only a finished book has it. */
  readonly finishedAt?: number | undefined;
  /** `true` for a book of paper: it has no file, so nothing opens it. */
  readonly isPaper?: true;
  /** `true` when it stands on a shelf that the reader has made. */
  readonly isOnOwnShelf?: true;
}

/** A shelf that the reader has made, with the books that are there. */
export interface FilledShelf extends Pick<OwnShelf, "name"> {
  readonly id: string;
  /** In the order of the shelf. The book to continue can be among them. */
  readonly books: readonly ShelfBook[];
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
  /** What the reader has made, the newest first. Its books stand in `others` as well. */
  readonly ownShelves: readonly FilledShelf[];
}

/** The books on each shelf, in its own order. */
export type Shelves = Readonly<Record<ShelfName, readonly ShelfBook[]>>;

/**
 * Puts books on their shelves: the wishes in the order of the reader, the finished ones with the last one first, the others as
 * they come.
 */
export function sortIntoShelves(books: readonly ShelfBook[]): Shelves {
  const on = (shelf: ShelfName): readonly ShelfBook[] =>
    books.filter((book) => book.shelf === shelf);
  return {
    started: on("started"),
    wanted: inOrderOfWishes(on("wanted")),
    new: on("new"),
    finished: on("finished").toSorted((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
  };
}

/** The four kinds of record behind the shelf, as the storage lists them. */
export interface ShelfRecords {
  readonly books: readonly Stored<Book>[];
  readonly editions: readonly Stored<Edition>[];
  readonly places: readonly Stored<Place>[];
  readonly ownShelves: readonly Stored<OwnShelf>[];
}

/** Where the reader was last in a book, and in which of its editions. */
interface LastPlace {
  readonly edition: Edition;
  readonly place: Place;
}

/** Arranges the books that are on the shelf. */
export function arrangeShelf({ books, editions, places, ownShelves }: ShelfRecords): Shelf {
  const editionsOfBook = Map.groupBy(editions, ({ bookId }) => bookId);
  const lastPlaceOfBook = findLastPlaces(editions, places);
  const onOwnShelf = new Set(ownShelves.flatMap((shelf) => shelf.books));
  const movedAt = ({ id }: Stored<Book>): number | undefined =>
    lastPlaceOfBook.get(id)?.place.movedAt;

  const inOrder = shelfByLastUse(books, movedAt);
  // Not simply the first one: a book that was taken off and added again stands in front, but was read long ago.
  const [continued] = inOrder
    .filter((book) => movedAt(book) !== undefined && shelfOf(book, movedAt(book)) === "started")
    .toSorted((a, b) => (movedAt(b) ?? 0) - (movedAt(a) ?? 0));

  const describe = (book: Stored<Book>): ShelfBook => ({
    ...whatReaderSaid(book, movedAt(book)),
    id: book.id,
    medium:
      (lastPlaceOfBook.get(book.id)?.edition ?? editionsOfBook.get(book.id)?.[0])?.medium ?? "text",
    title: book.title,
    authors: book.authors,
    language: book.language,
    addedAt: book.addedAt,
    cover: editionsOfBook.get(book.id)?.find(({ cover }) => cover !== undefined)?.cover,
    reading: describeReading(book, lastPlaceOfBook.get(book.id)),
    ...(onOwnShelf.has(book.id) && { isOnOwnShelf: true }),
  });
  const toContinue = continued && describe(continued);
  const others = inOrder.filter((book) => book !== continued).map(describe);
  return { toContinue, others, ownShelves: fillShelves(ownShelves, { toContinue, others }) };
}

/** Puts the books on the shelves of the reader. One that has left the library is passed over. */
function fillShelves(
  ownShelves: ShelfRecords["ownShelves"],
  shelf: Pick<Shelf, "toContinue" | "others">,
): readonly FilledShelf[] {
  const known = new Map(listBooks(shelf).map((book) => [book.id, book]));
  return newestShelfFirst(ownShelves).map(({ id, name, books }) => ({
    id,
    name,
    books: books.flatMap((bookId) => known.get(bookId) ?? []),
  }));
}

/** Returns what the reader has done with a book besides reading it. */
function whatReaderSaid(
  book: Stored<Book>,
  movedAt: number | undefined,
): Pick<ShelfBook, "shelf" | "wish" | "opinion" | "finishedAt" | "isPaper"> {
  const { wish, opinion, isFinished, finishedAt, paper, addedAt } = book;
  return {
    shelf: shelfOf(book, movedAt),
    ...(wish && { wish }),
    ...(opinion && { opinion }),
    ...(isFinished && { finishedAt: finishedAt ?? movedAt ?? addedAt }),
    ...(paper && { isPaper: true }),
  };
}

/**
 * Returns the shelf with the very objects of the shelf before it for all books of which nothing has changed. `arrangeShelf`
 * describes every book anew, and that comes with each page that is turned: by its object a component knows that it has
 * nothing to draw again, or 500 books would be drawn for the one that moved.
 */
export function keepUnchanged({ toContinue, others, ownShelves }: Shelf, before: Shelf): Shelf {
  const known = new Map(listBooks(before).map((book) => [book.id, book]));
  const keep = (book: ShelfBook): ShelfBook => {
    const old = known.get(book.id);
    return old !== undefined && isSame(old, book) ? old : book;
  };
  return {
    toContinue: toContinue && keep(toContinue),
    others: others.map(keep),
    ownShelves: ownShelves.map((shelf) => ({ ...shelf, books: shelf.books.map(keep) })),
  };
}

/** Returns one book of the shelf, or `undefined` when it does not stand there. */
export const findBook = ({ toContinue, others }: Shelf, bookId: string): ShelfBook | undefined =>
  toContinue?.id === bookId ? toContinue : others.find(({ id }) => id === bookId);

/** Returns every book once, the one to continue first. */
export const listBooks = ({
  toContinue,
  others,
}: Pick<Shelf, "toContinue" | "others">): readonly ShelfBook[] =>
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

function describeReading({ isFinished, paper }: Book, last: LastPlace | undefined): Reading {
  if (isFinished) return { state: "finished" };
  if (last === undefined) return { state: paper?.startedAt === undefined ? "new" : "started" };
  const { edition, place } = last;
  const { recording } = edition;
  return {
    state: "started",
    percent: percentAt(edition, place.locator),
    ...(recording && {
      secondsLeft: Math.max(0, recording.seconds - (place.locator.secondsBefore ?? 0)),
    }),
  };
}

/** Returns how much of a text or a recording lies before a place, or `undefined` when nobody has counted the text. */
export function percentAt(edition: Edition, locator: Place["locator"]): number | undefined {
  const percent =
    edition.recording === undefined
      ? percentOfText(edition.outline, locator)
      : ((locator.secondsBefore ?? 0) * 100) / edition.recording.seconds;
  // 0 would say that it is not begun, and 100 that it is finished; both are said in words.
  return percent === undefined ? undefined : Math.min(Math.max(Math.floor(percent), 1), 99);
}

/** Multiplies before it divides: 29 of 100 is 29, and 0.29 times 100 is a little less. */
function percentOfText(outline: Edition["outline"], locator: Place["locator"]): number | undefined {
  const left = measureLeft(outline, locator)?.book.characters;
  const all = outline === undefined ? 0 : measureBook(outline).characters;
  // One piece without a letter, or with a single one, has nothing between its beginning and its end.
  return left === undefined || all <= 1 ? undefined : ((all - left) * 100) / all;
}
