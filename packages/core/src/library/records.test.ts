// What the records of the shelf may hold. app/test/stored-records-page.test.ts compares them with the page that describes
// them, and app/test/stored-kinds.test.ts opens the saved copy of their storage step.
import { assertRefused, listWrongValues, putInto } from "@app/core/contracts/kit";
import { BOOK, type Book, EDITION, FILE, type OriginalFile, type Series } from "@app/core/library";
import { describe, expect, it } from "vitest";
import { madeUpBook } from "./test/made-up-books.ts";

const ALICE = madeUpBook({
  title: "Alice's Adventures in Wonderland",
  authors: ["Lewis Carroll"],
  series: { name: "Alice", number: 1 },
  language: "en",
});

type WrongValuesOf<Fields> = Record<keyof Fields, readonly unknown[]>;

// `satisfies` makes the tables complete: a new field without a wrong value does not compile.
const WRONG_BOOKS = [
  ...listWrongValues({
    title: [undefined, "", 7],
    authors: [undefined, "Lewis Carroll", [""], [null]],
    series: [null, "Alice"],
    language: ["", null],
    addedAt: [undefined, -1, 1.5],
    isOnShelf: [undefined, 1],
    isFinished: [undefined, "no"],
    finishedAt: [-1, "today"],
    wish: [null, true],
    opinion: [null, "good"],
    paper: [null, true],
  } satisfies WrongValuesOf<Book>),
  ...listWrongValues(
    {
      name: [undefined, "", 1],
      number: [null, "1", Number.NaN],
    } satisfies WrongValuesOf<Series>,
    "series.",
  ),
];
const WRONG_WORDS_OF_READER = [
  ["wish.place", { wish: { since: 1 } }],
  ["wish.since", { wish: { since: -1, place: 0 } }],
  ["opinion.paws", { opinion: { paws: 0 } }],
  ["opinion.sentence", { opinion: { sentence: "" } }],
  ["paper.startedAt", { paper: { startedAt: -1 } }],
] as const;
const WRONG_FILES = listWrongValues({
  bytes: [undefined, -1, 0.5, "1"],
} satisfies WrongValuesOf<OriginalFile>);

describe("the records of the shelf", () => {
  it.each(WRONG_BOOKS)("refuse a book whose %s is %j", (path, value) => {
    assertRefused(BOOK, putInto(ALICE, path, value), path);
  });

  it.each(WRONG_WORDS_OF_READER)("refuse a book with a wrong %s", (path, wrong) => {
    assertRefused(BOOK, { ...ALICE, ...wrong }, path);
  });

  it.each(WRONG_FILES)("refuse a file whose %s is %j", (path, value) => {
    assertRefused(FILE, putInto({ id: "f", version: 4, bytes: 1 }, path, value), path);
  });

  it("let a book do without series and language, and without authors", () => {
    expect(BOOK.check(madeUpBook({ title: "Бай Ганьо" })).ok).toBe(true);
  });

  it("keep what the reader wants and says, and a book of paper", () => {
    const wanted = { ...ALICE, wish: { since: 5, place: -1 }, paper: {} };
    expect(BOOK.check(wanted).ok).toBe(true);
    const said = { ...ALICE, finishedAt: 9, opinion: { paws: 5, sentence: "Мила книга." } };
    expect(BOOK.check(said).ok).toBe(true);
  });

  it("let one book have a text and a recording", () => {
    const text = { id: "t", version: 16, bookId: ALICE.id, medium: "text", format: "epub" };
    const audio = { ...text, id: "a", medium: "audio", format: "m4b" };
    const books = [text, audio].map((edition) => {
      const checked = EDITION.check(edition);
      return checked.ok && checked.value.bookId;
    });
    expect(books).toEqual([ALICE.id, ALICE.id]);
  });

  it("keep the title and the authors of a book that was taken off the shelf", () => {
    const removed = { ...ALICE, isOnShelf: false };
    expect(BOOK.check(removed)).toMatchObject({ ok: true, value: { authors: ["Lewis Carroll"] } });
    expect(BOOK.check({ ...removed, title: undefined }).ok).toBe(false);
    expect(BOOK.check({ ...removed, authors: undefined }).ok).toBe(false);
  });
});
