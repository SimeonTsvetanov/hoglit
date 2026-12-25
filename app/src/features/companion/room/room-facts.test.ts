// What the room shows of a reader: only what is recorded, and nothing twice.
import type { Edition, Stored } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import type { ReadingRecords } from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import { type MadeUpReading, recordsOf } from "../test/made-up-reading.ts";
import { coversOf, spinesOf } from "./bookcase.ts";
import { gatherFacts } from "./room-facts.ts";

const bookOf = (id: string, own: Partial<Book> = {}): Stored<Book> => ({
  id,
  version: 4,
  title: `The book ${id}`,
  authors: [],
  addedAt: 1,
  isOnShelf: true,
  isFinished: false,
  ...own,
});
const editionOf = (id: string, medium: Edition["medium"] = "text"): Stored<Edition> => ({
  id,
  version: 16,
  bookId: id,
  medium,
  format: medium === "text" ? "epub" : "m4b",
});
const placeOf = (id: string, movedAt: number): ReadingRecords["places"][number] => {
  const [session] = recordsOf([{ minutes: 1 }]).sessions;
  if (session === undefined) throw new Error("The made-up reading has no session.");
  return { id, version: 16, locator: session.from, movedAt };
};
const factsOf = (readings: readonly MadeUpReading[], own: Partial<ReadingRecords> = {}) =>
  gatherFacts({ ...recordsOf(readings), ...own }, 30);

describe("the month on the wall", () => {
  it("has a dot for each day from its first minute on, larger for a longer one", () => {
    const { month } = factsOf([
      { minutes: 50 },
      { minutes: 9, daysAgo: 1 },
      { minutes: 0.5, daysAgo: 2 },
      { minutes: 60, daysAgo: 40 },
    ]);
    expect(month.days).toHaveLength(31);
    // December 2026 begins on a Tuesday.
    expect(month.days[0]).toEqual({ date: 1, column: 1, row: 0, share: undefined });
    expect(month.days.filter(({ share }) => share !== undefined)).toEqual([
      { date: 22, column: 1, row: 3, share: 0.2 },
      { date: 23, column: 2, row: 3, share: 1 },
    ]);
    expect(month.daysWithBook).toBe(2);
  });

  it("counts the steps of this month alone, one for a day however long", () => {
    const { month } = factsOf([
      { minutes: 20 },
      { minutes: 200, daysAgo: 1 },
      { minutes: 19, daysAgo: 2 },
      { minutes: 60, daysAgo: 40 },
    ]);
    expect(month.steps).toBe(2);
  });
});

describe("the books that lie ready", () => {
  const books = ["a", "b", "c", "d"].map((id) => bookOf(id, { isFinished: id === "c" }));
  const editions = [editionOf("a"), editionOf("b"), editionOf("c"), editionOf("d", "audio")];

  it("on the desk lies the one that was open last and is not finished", () => {
    const places = [placeOf("a", 5), placeOf("b", 9), placeOf("c", 20)];
    expect(factsOf([], { books, editions, places }).toRead?.id).toBe("b");
  });

  it("the desk stays free before the first book was opened, but the gramophone offers a new one", () => {
    const { toRead, toHear } = factsOf([], { books, editions });
    expect(toRead).toBeUndefined();
    expect(toHear).toMatchObject({ id: "d", isBegun: false });
    const begun = factsOf([], { books, editions, places: [placeOf("d", 5)] });
    expect(begun.toHear).toMatchObject({ id: "d", isBegun: true });
  });

  it("a book that has left the shelf lies nowhere", () => {
    const gone = books.map((book) => ({ ...book, isOnShelf: false }));
    const { toRead, toHear, shelf } = factsOf([], {
      books: gone,
      editions,
      places: [placeOf("a", 5)],
    });
    expect([toRead, toHear, shelf.books]).toEqual([undefined, undefined, 0]);
  });
});

describe("the bookcase", () => {
  it("keeps the place and the colour of every spine when another book comes", () => {
    const books = ["x", "y", "z"].map((id, index) => bookOf(id, { addedAt: index }));
    expect(spinesOf(books).slice(0, 2)).toEqual(spinesOf(books.slice(0, 2)));
  });

  it("holds the 45 newest books, nine on a board", () => {
    const books = Array.from({ length: 50 }, (_, index) =>
      bookOf(`b${String(index)}`, { addedAt: index }),
    );
    const spines = spinesOf(books);
    expect(spines).toHaveLength(45);
    expect(spines[0]?.id).toBe("b5");
    expect(new Set(spines.map(({ y, height }) => y + height)).size).toBe(5);
  });

  it("the board of the year has room for 21 covers", () => {
    expect([coversOf(0), coversOf(4), coversOf(40)].map(({ length }) => length)).toEqual([
      0, 4, 21,
    ]);
  });
});
