// The orders of the shelf.
import type { Stored } from "@app/core/contracts";
import { type Book, shelfByLastUse, shelfByTitle } from "@app/core/library";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { madeUpBook, titlesOf } from "./test/made-up-books.ts";

/** Written by hand, as a person would look for them. Beside some stands what the line is there for. */
const TITLES_IN_ORDER = [
  "***", // nothing to sort by
  "7 приказки", // numbers first, by their size
  "1984",
  "2001: A Space Odyssey",
  "20000 Leagues Under the Sea",
  "The A.B.C. Murders",
  "A.I. Superpowers", // under A, as the next three: their "A" is no article
  "“A” Is for Alibi",
  "À rebours",
  "A – Z of Birds",
  "Alice's Adventures in Wonderland",
  "animal farm", // capitals do not count
  "A Child's Garden of Verses", // under C
  "An Egg", // under E
  "Émile", // accents do not count
  "Emma",
  "“The Gift of the Magi”", // under G, also in quotation marks
  "New Grub Street", // a word ends before a longer one goes on
  "The Newcomes",
  "Tom Swift, Book 2", // 2 before 10
  "Tom Swift: Book 10",
  "Tom Swift: Book 999",
  "Tom Swift: Book 1000",
  "Walden: Economy",
  "А утрините тук са тихи", // Cyrillic after Latin; the Bulgarian "А" is no article
  "Бай Ганьо",
  "Дворът с кестена",
  "Думите ѝ", // "ѝ" is "и"
  "Думите и делата",
  "Ёлка", // "ё" is "е"
  "Епопея на забравените",
  "Индже",
  "Йовковата врата", // "й" after "и"
  "Книга за децата",
  "Краища",
  "Крайморие",
  "По жицата",
  "„Под игото“", // quotation marks do not count
  "Том 2",
  "Том 10",
  "Щъркелово гнездо",
  "Ъгълът",
  "Юнашки песни",
  "Ябълката",
];

const ALICE = { name: "Alice" };
/** The books of a series stand where its name belongs, whatever their own titles are. */
const SERIES_IN_ORDER = [
  madeUpBook({ title: "Agnes Grey" }),
  madeUpBook({ title: "The Nursery Alice", series: { ...ALICE, number: 0 } }),
  madeUpBook({ title: "Wonderland", series: { ...ALICE, number: 1 } }),
  madeUpBook({ title: "A Tea Party", series: { name: "The Alice", number: 1.5 } }),
  madeUpBook({ title: "The Looking-Glass", series: { name: "ALICE", number: 2 } }),
  madeUpBook({ title: "Collected Letters", series: { ...ALICE, number: 10 } }),
  madeUpBook({ title: "Calendar", series: { ...ALICE, number: 1001 } }),
  madeUpBook({ title: "The Picnic", series: ALICE }), // no number: after the others, by title
  madeUpBook({ title: "A Riddle", series: ALICE }),
  madeUpBook({ title: "Allegories" }),
];

describe("the shelf by title", () => {
  it("has English and Bulgarian titles in the order of the table", () => {
    const books = TITLES_IN_ORDER.map((title) => madeUpBook({ title }));
    expect(titlesOf(shelfByTitle(books.toReversed()))).toEqual(TITLES_IN_ORDER);
  });

  it("has the books of a series together, by their number", () => {
    expect(shelfByTitle(SERIES_IN_ORDER.toReversed())).toEqual(SERIES_IN_ORDER);
  });

  // When this fails: `fc.assert(property, { seed, path, endOnFailure: true })` with the two from the message.
  it("is the same in whatever order the storage lists the books, also when two have one title", async () => {
    const books = [
      ...SERIES_IN_ORDER,
      ...["Emma", "EMMA", "Емма"].flatMap((title) =>
        ["1", "2"].map((id) => madeUpBook({ title, id: `${title}${id}` })),
      ),
    ];
    const expected = shelfByTitle(books);
    const anyOrder = fc.shuffledSubarray(books, { minLength: books.length });
    await fc.assert(
      fc.property(anyOrder, (listed) => {
        expect(shelfByTitle(listed)).toEqual(expected);
      }),
    );
  });
});

describe("the shelf by last use", () => {
  const readAt = new Map([
    ["read long ago", 10],
    ["read today", 90],
    ["came back", 20],
  ]);
  const lastReadAt = ({ id }: Stored<Book>): number | undefined => readAt.get(id);

  it("begins with the book that was read or added last", () => {
    const books = [
      madeUpBook({ title: "read long ago", addedAt: 5 }),
      madeUpBook({ title: "never opened", addedAt: 50 }),
      madeUpBook({ title: "read today", addedAt: 1 }),
      madeUpBook({ title: "came back", addedAt: 70 }), // taken off after 20, and added again
    ];
    expect(titlesOf(shelfByLastUse(books, lastReadAt))).toEqual([
      "read today",
      "came back",
      "never opened",
      "read long ago",
    ]);
  });

  it("does not depend on the storage when two books came at one moment", () => {
    const books = [madeUpBook({ title: "a" }), madeUpBook({ title: "b" })];
    const listed = [books, books.toReversed()].map((list) => shelfByLastUse(list, lastReadAt));
    expect(listed).toEqual([books, books]);
  });
});

it("a book that was taken off stands on no shelf", () => {
  const books = [
    madeUpBook({ title: "Emma" }),
    madeUpBook({ title: "Persuasion", isOnShelf: false }),
  ];
  expect(titlesOf(shelfByTitle(books))).toEqual(["Emma"]);
  expect(titlesOf(shelfByLastUse(books, () => undefined))).toEqual(["Emma"]);
});
