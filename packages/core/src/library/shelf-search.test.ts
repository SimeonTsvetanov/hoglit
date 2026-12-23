// What finds a book, and what does not.
import { createShelfSearch } from "@app/core/library";
import { readRecord, SOUND_BOOKS } from "@app/samples";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { madeUpBook, titlesOf } from "./test/made-up-books.ts";

const BOOKS = [
  madeUpBook({
    title: "Alice’s Adventures in Wonderland",
    authors: ["Lewis Carroll", "Flann O'Brien"],
    series: { name: "Дълга поредица", number: 1 },
  }),
  madeUpBook({ title: "„Под игото“", authors: ["Иван Вазов"] }),
  madeUpBook({ title: "Спомен–роман за ѝ", authors: ["Йордан Йовков"] }),
  madeUpBook({ title: "Ёлка Émile Straße", authors: ["J. R. R. Tolkien"] }),
  madeUpBook({ title: "Η Οδύσσεια" }),
  madeUpBook({
    title: "Œuvres d’Æsop Ⅳ",
    authors: ["Jo Nesbø", "Stanisław Lem", "Đorđe Balašević"],
  }),
];
const [ALICE, YOKE, MEMORY, TREE, ODYSSEY, NORTH] = titlesOf(BOOKS);
const search = createShelfSearch(BOOKS);

describe("the search in the shelf", () => {
  it.each([
    ["a part of a title", "wonder", ALICE],
    ["a part of an author", "carr", ALICE],
    ["a second author", "flann", ALICE],
    ["a part of a series", "поредиц", ALICE],
    ["other capitals", "ПОД ИГОТО", YOKE],
    ["words in any order, out of different fields", "вазов под", YOKE],
    ["spaces around and between", "  под   игото ", YOKE],
    ["the quotation marks of the title", "„Под", YOKE],
    ["other quotation marks", '"под игото"', YOKE],
    ["a straight apostrophe for a curly one", "alice's", ALICE],
    ["no apostrophe", "obrien", ALICE],
    ["another dash", "спомен-роман", MEMORY],
    ["a space for a dash", "спомен роман", MEMORY],
    ["и for ѝ", "роман за и", MEMORY],
    ["й in two parts, as a Mac writes it", "\u0418\u0306овков", MEMORY],
    ["е for ё", "елка", TREE],
    ["a letter without its accent", "emile", TREE],
    ["an accent too many", "émilë", TREE],
    ["ss for ß", "STRASSE", TREE],
    ["the capital ß", "STRAẞE", TREE],
    ["o for ø", "nesbo", NORTH],
    ["the capital Ø", "NESBØ", NORTH],
    ["l for ł", "stanislaw", NORTH],
    ["d for đ", "dorde", NORTH],
    ["ae for æ", "aesop", NORTH],
    ["oe for œ", "oeuvres", NORTH],
    ["letters for a Roman number that is one sign", "iv", NORTH],
    ["a part of a Greek word, whose last σ is another letter", "ΟΔΎΣ", ODYSSEY],
    ["initials", "J.R.R. Tolkien", TREE],
    ["a soft hyphen out of a copied text", "вазо\u00adв", YOKE],
  ])("finds a book by %s: %j", (_what, typed, title) => {
    expect(titlesOf(search(typed))).toEqual([title]);
  });

  it.each([
    ["a word that is nowhere", "wonder dog"],
    ["и for й, which is another letter", "иовков"],
    ["the end of one word and the start of the next as one", "подигото"],
    ["the end of the title and the start of the author as one word", "wonderlandlewis"],
  ])("finds nothing by %s: %j", (_what, typed) => {
    expect(search(typed)).toEqual([]);
  });

  it.each(["", "  ", "?!"])("shows the whole shelf, in its order, for %j", (typed) => {
    expect(search(typed)).toEqual(BOOKS);
  });

  it("reads no more than the first 500 characters that were typed", () => {
    expect(titlesOf(search(`${"под ".repeat(125)}nowhere`))).toEqual([YOKE]);
  });

  it("finds no book that was taken off the shelf", () => {
    const books = BOOKS.map((book) => ({ ...book, isOnShelf: book.title !== YOKE }));
    expect(createShelfSearch(books)("под")).toEqual([]);
  });

  // When this fails: `fc.assert(property, { seed, path, endOnFailure: true })` with the two from the message.
  it("finds a book by any part of its title, author or series, whatever the capitals", async () => {
    const anyLine = fc
      .string({ unit: "grapheme", minLength: 1 })
      .map((text) => text.normalize("NFC"));
    const anyTitle = fc.oneof(
      anyLine,
      fc.constantFrom(...SOUND_BOOKS.map((name) => readRecord(name).title), "ΟΔΟΣ ΣΟΦΙΑΣ"),
    );
    const anyPart = fc.tuple(anyTitle, fc.nat(), fc.nat()).map(([text, from, length]) => {
      const letters = Array.from(text); // whole characters, never half of one
      const start = from % letters.length;
      return { text, part: letters.slice(start, start + 1 + (length % letters.length)).join("") };
    });
    await fc.assert(
      fc.property(
        anyPart,
        fc.constantFrom("title", "author", "series"),
        ({ text, part }, field) => {
          const book = madeUpBook({
            title: field === "title" ? text : "-",
            authors: field === "author" ? ["-", text] : [],
            series: field === "series" ? { name: text } : undefined,
          });
          const find = createShelfSearch([book]);
          for (const typed of [part, part.toUpperCase(), part.toLowerCase()]) {
            expect(find(typed)).toEqual([book]);
          }
        },
      ),
      { numRuns: 1_000 },
    );
  });
});
