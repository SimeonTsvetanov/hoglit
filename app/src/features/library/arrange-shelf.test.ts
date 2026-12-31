import type { Edition, Stored } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import type { Place } from "@app/core/locator";
import { describe, expect, it } from "vitest";
import { arrangeShelf, keepUnchanged, type Shelf, type ShelfRecords } from "./arrange-shelf.ts";

/** Makes a book on the shelf. Its id is its title. */
const madeUpBook = (book: Partial<Book> & Pick<Book, "title">): Stored<Book> => ({
  id: book.title,
  version: 4,
  authors: [],
  addedAt: 0,
  isOnShelf: true,
  isFinished: false,
  ...book,
});

const edition = (
  id: string,
  fields: Partial<Omit<Stored<Edition>, "id">> = {},
): Stored<Edition> => ({
  id,
  version: 4,
  bookId: id,
  medium: "text",
  format: "epub",
  ...fields,
});

const outlineOf = (characters: number) => ({
  outline: { countingRule: 1, chapters: [{ characters, words: 200 }], contents: [] },
});
const COUNTED = outlineOf(1000);

const placeIn = (id: string, movedAt: number, charactersBefore = 0): Stored<Place> => ({
  id,
  version: 7,
  movedAt,
  locator: {
    chapter: 0,
    charactersBefore,
    countingRule: 1,
    around: { before: "", after: "" },
    progress: charactersBefore / 1000,
  },
});

/** Arranges a shelf without any that the reader has made, unless one is given. */
const arrange = (records: Omit<ShelfRecords, "ownShelves"> & Partial<ShelfRecords>): Shelf =>
  arrangeShelf({ ownShelves: [], ...records });

/** Every title in the order of the screen, the book to continue first and in brackets. */
const titlesOf = ({ toContinue, others }: Shelf): readonly string[] => [
  ...(toContinue ? [`[${toContinue.title}]`] : []),
  ...others.map(({ title }) => title),
];

describe("the order of the shelf", () => {
  const books = [
    madeUpBook({ title: "old", addedAt: 1 }),
    madeUpBook({ title: "new", addedAt: 30 }),
    madeUpBook({ title: "read", addedAt: 2 }),
    madeUpBook({ title: "read last", addedAt: 3 }),
  ];
  const editions = books.map(({ id }) => edition(id));

  it("puts the book read last on top and the others by their last use", () => {
    const places = [placeIn("read", 20), placeIn("read last", 25)];
    expect(titlesOf(arrange({ books, editions, places }))).toEqual([
      "[read last]",
      "new",
      "read",
      "old",
    ]);
  });

  it("offers nothing to continue while no book has been begun", () => {
    expect(titlesOf(arrange({ books, editions, places: [] }))).toEqual([
      "new",
      "read last",
      "read",
      "old",
    ]);
  });

  it("offers the one read before when the last one is finished", () => {
    const finished = books.map((book) => ({ ...book, isFinished: book.id === "read last" }));
    const places = [placeIn("read", 20), placeIn("read last", 25)];
    expect(titlesOf(arrange({ books: finished, editions, places }))).toEqual([
      "[read]",
      "new",
      "read last",
      "old",
    ]);
  });

  it("does not take a book that was added again for the one read last", () => {
    const places = [placeIn("read", 20), placeIn("new", 5)];
    const { toContinue, others } = arrange({ books, editions, places });
    expect(toContinue?.title).toBe("read");
    expect(others[0]?.title).toBe("new");
  });

  it("leaves out what was taken off, and a place whose edition is gone", () => {
    const gone = books.map((book) => ({ ...book, isOnShelf: book.id !== "read last" }));
    const places = [placeIn("read last", 25), placeIn("nobody's", 99)];
    expect(titlesOf(arrange({ books: gone, editions, places }))).toEqual(["new", "read", "old"]);
  });
});

describe("how far a book is read", () => {
  const reading = (fields: object, before?: number, isFinished = false) => {
    const { toContinue, others } = arrange({
      books: [madeUpBook({ title: "Walden", isFinished })],
      editions: [edition("Walden", fields)],
      places: before === undefined ? [] : [placeIn("Walden", 1, before)],
    });
    return (toContinue ?? others[0])?.reading;
  };

  it.each([
    ["new without a place", COUNTED, undefined, { state: "new" }],
    ["a share of its characters", COUNTED, 240, { state: "started", percent: 24 }],
    ["exact where a fraction of a number is not", COUNTED, 80, { state: "started", percent: 8 }],
    ["begun and not 0 on its first page", COUNTED, 0, { state: "started", percent: 1 }],
    ["not finished and not 100 on its last", COUNTED, 1000, { state: "started", percent: 99 }],
    ["begun, without a guess, while nobody has counted it", {}, 240, { state: "started" }],
    ["begun, without a guess, in a book of pictures", outlineOf(0), 0, { state: "started" }],
  ])("is %s", (_, fields, before, expected) => {
    expect(reading(fields, before)).toEqual(expected);
  });

  it("is, of a recording, the share of its seconds, and says that it is one", () => {
    const place = placeIn("Alice", 1);
    const { toContinue } = arrange({
      books: [madeUpBook({ title: "Alice" })],
      editions: [
        edition("Alice", {
          medium: "audio",
          recording: { seconds: 1000, chapters: [], parts: [] },
        }),
      ],
      places: [{ ...place, locator: { ...place.locator, secondsBefore: 290 } }],
    });
    expect(toContinue).toMatchObject({
      medium: "audio",
      reading: { state: "started", percent: 29 },
    });
  });

  it("is finished, wherever the place is", () => {
    expect(reading(COUNTED, 240, true)).toEqual({ state: "finished" });
  });
});

it("takes the cover from any edition that has one, the newest place of all, and the language", () => {
  const cover = { fingerprint: "f", mediaType: "image/png" };
  const { toContinue } = arrange({
    books: [madeUpBook({ title: "Walden", language: "en" })],
    editions: [
      edition("text", { bookId: "Walden", ...COUNTED }),
      edition("sound", { bookId: "Walden", cover }),
    ],
    places: [placeIn("text", 9, 500), placeIn("sound", 3, 100)],
  });
  expect(toContinue).toMatchObject({ cover, language: "en", reading: { percent: 50 } });
});

describe("a shelf that is arranged again", () => {
  const cover = { fingerprint: "f", mediaType: "image/png" };
  const books = ["Alice", "Magi", "Walden"].map((title) => madeUpBook({ title, authors: ["A"] }));
  const editions = books.map(({ id }) => edition(id, { cover, ...COUNTED }));
  const before = arrange({ books, editions, places: [placeIn("Alice", 1)] });

  it("keeps the very object of each book but the one that was read", () => {
    const places = [placeIn("Alice", 1), placeIn("Magi", 2, 500)];
    const now = keepUnchanged(arrange({ books, editions, places }), before);
    expect(titlesOf(now)).toEqual(["[Magi]", "Alice", "Walden"]);
    expect(now.toContinue).toMatchObject({ reading: { percent: 50 } });
    expect(now.others[0]).toBe(before.toContinue);
    expect(now.others[1]).toBe(before.others[1]);
  });

  it.each<[string, Partial<Book>]>([
    ["title", { title: "Another" }],
    ["authors", { authors: ["A", "B"] }],
    ["language", { language: "bg" }],
    ["reading", { isFinished: true }],
  ])("shows a new %s", (_, change) => {
    const changed = books.map((book) => ({ ...book, ...(book.id === "Walden" && change) }));
    const arranged = arrange({ books: changed, editions, places: [placeIn("Alice", 1)] });
    expect(keepUnchanged(arranged, before)).toEqual(arranged);
    expect(arranged).not.toEqual(before);
  });
});
