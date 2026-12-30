// The lists that ship: every row is a book, and what a reader types finds it.
import { expect, it } from "vitest";
import { createFinder } from "./find-books.ts";
import { TOPICS } from "./free-book.ts";
import { LIST_LANGUAGES, loadList } from "./load-lists.ts";

const LISTS = (["text", "audio"] as const).flatMap((medium) =>
  LIST_LANGUAGES.map((language) => ({ medium, language })),
);

it.each(LISTS)("has only whole rows in $medium $language, each book once", async (list) => {
  const books = await loadList(list.medium, list.language);
  expect(books.length).toBeGreaterThan(0);
  const id = list.medium === "text" ? /^\d+$/ : /^[\w.-]+$/;
  const broken = books.filter(
    (book) =>
      !id.test(book.id) ||
      book.title.trim() === "" ||
      /[<>\n]|\$[a-z] /.test(book.title) ||
      !(book.much > 0),
  );
  expect(broken).toEqual([]);
  expect(new Set(books.map((book) => book.id)).size).toBe(books.length);
});

it("finds a book by parts of its title and its author, in any order and in small letters", async () => {
  const find = createFinder(await loadList("text", "en"));
  expect(find({ typed: "austen pride" })[0]?.title).toBe("Pride and Prejudice");
  expect(find({ typed: "  " })).toHaveLength(3000);
  expect(find({ typed: "no such book at all" })).toEqual([]);
});

it("finds the Bulgarian books in Bulgarian letters", async () => {
  const find = createFinder(await loadList("text", "bg"));
  expect(find({ typed: "вазов" }).map(({ title }) => title)).toEqual(["Епопея на забравените"]);
});

it.each(TOPICS)("has books to read for the topic %s, and only those", async (topic) => {
  const found = createFinder(await loadList("text", "en"))({ typed: "", topic });
  expect(found.length).toBeGreaterThan(20);
  expect(found.every(({ topics }) => topics.includes(topic))).toBe(true);
});
