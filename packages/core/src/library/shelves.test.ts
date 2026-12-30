import { describe, expect, it } from "vitest";
import { inOrderOfWishes, moveWish, placeAtEnd, shelfOf } from "./shelves.ts";

const book = { isFinished: false };

describe("shelfOf", () => {
  it("puts a book that nobody has touched among the new ones", () => {
    expect(shelfOf(book, undefined)).toBe("new");
  });

  it("begins a book by reading it, also one that was wanted", () => {
    expect(shelfOf(book, 5)).toBe("started");
    expect(shelfOf({ ...book, wish: { since: 4, place: 0 } }, 5)).toBe("started");
  });

  it("puts a begun book back among the wishes", () => {
    expect(shelfOf({ ...book, wish: { since: 6, place: 0 } }, 5)).toBe("wanted");
  });

  it("knows from a book of paper only what the reader has said", () => {
    expect(shelfOf({ ...book, paper: {} }, undefined)).toBe("new");
    expect(shelfOf({ ...book, paper: { startedAt: 5 } }, undefined)).toBe("started");
    expect(
      shelfOf({ ...book, paper: { startedAt: 5 }, wish: { since: 9, place: 0 } }, undefined),
    ).toBe("wanted");
  });

  it("keeps a finished book finished, whatever else is known", () => {
    expect(shelfOf({ isFinished: true, wish: { since: 9, place: 0 } }, 5)).toBe("finished");
  });
});

describe("the wishes", () => {
  const wishes = [
    { id: "b", wish: { since: 2, place: 1 } },
    { id: "a", wish: { since: 1, place: 1 } },
    { id: "c", wish: { since: 3, place: 0 } },
  ];

  it("stand in the order of the reader", () => {
    expect(inOrderOfWishes(wishes).map(({ id }) => id)).toEqual(["c", "a", "b"]);
  });

  it("move, and every other one keeps its order", () => {
    const places = moveWish(inOrderOfWishes(wishes), "b", 0);
    expect([...places]).toEqual([
      ["b", 0],
      ["c", 1],
      ["a", 2],
    ]);
    expect([...moveWish(inOrderOfWishes(wishes), "c", 99).keys()]).toEqual(["a", "b", "c"]);
  });

  it("get a new one at their end", () => {
    const stored = {
      version: 4,
      title: "T",
      authors: [],
      addedAt: 0,
      isOnShelf: true,
      isFinished: false,
    };
    expect(placeAtEnd([])).toBe(0);
    expect(placeAtEnd(wishes.map((one) => ({ ...stored, ...one })))).toBe(2);
  });
});
