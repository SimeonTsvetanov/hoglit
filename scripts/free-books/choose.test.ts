// Who may stand in the lists, and which edition of a book does.
import { expect, it } from "vitest";
import { bitsOf, chooseRows, isFree, lastFreeDeath, type ToldBook } from "./choose.ts";

const book = (more: Partial<ToldBook>): ToldBook => ({
  id: 1,
  title: "The Sea",
  author: "Ada Lee",
  deaths: [1900],
  language: "en",
  much: 100,
  shelves: [],
  downloads: 1,
  ...more,
});

it("counts 70 years from the end of the year in which somebody died", () => {
  expect(lastFreeDeath(2026)).toBe(1955);
});

it("takes a book only when everybody who had a part in it is long dead", () => {
  expect(isFree({ deaths: [1955, -8] }, 1955)).toBe(true);
  expect(isFree({ deaths: [1900, 1956] }, 1955)).toBe(false);
  expect(isFree({ deaths: [1900, undefined] }, 1955)).toBe(false);
  expect(isFree({ deaths: [] }, 1955)).toBe(false);
});

it("puts first what most people take, and has each work once", () => {
  const rows = chooseRows(
    [
      book({ id: 1, downloads: 5 }),
      book({ id: 2, title: "The sea!", downloads: 9 }),
      book({ id: 3, title: "The Hill", downloads: 7, shelves: ["Adventure"] }),
      book({ id: 4, title: "The Wood", downloads: 6 }),
    ],
    { last: 1955, most: 2 },
  );
  expect(rows).toEqual([
    [2, "The sea!", "Ada Lee", 100, 0],
    [3, "The Hill", "Ada Lee", 100, 1],
  ]);
});

it("leaves out what nobody reads through, and what has no file", () => {
  const told = [
    book({ title: "A Dictionary of the Sea" }),
    book({ title: "The Sea, Vol. 2" }),
    book({ much: 0 }),
  ];
  expect(chooseRows(told, { last: 1955, most: 9 })).toEqual([]);
});

it("finds the topics in the words of the library", () => {
  expect(bitsOf(["Detective Fiction", "Children's Literature"])).toBe(0b10010);
  expect(bitsOf(["Cookery"])).toBe(0);
});
