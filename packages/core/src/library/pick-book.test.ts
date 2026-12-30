import { describe, expect, it } from "vitest";
import { pickBooks } from "./pick-book.ts";

const HOUR = 3_600;
const books = [
  { id: "begun", shelf: "started", seconds: 9 * HOUR },
  { id: "short", shelf: "new", seconds: HOUR / 2 },
  { id: "long", shelf: "wanted", seconds: 12 * HOUR },
  { id: "evening", shelf: "wanted", seconds: 4 * HOUR },
  { id: "paper", shelf: "wanted" },
  { id: "done", shelf: "finished", seconds: HOUR },
] as const;
const idsFor = (time: Parameters<typeof pickBooks>[1]): string[] =>
  pickBooks(books, time).map(({ id }) => id);

describe("pickBooks", () => {
  it("offers something short for a moment, or what lies begun", () => {
    expect(idsFor("moment").slice(0, 2)).toEqual(["short", "begun"]);
  });

  it("offers what an evening is enough for, and what is long for a journey", () => {
    expect(idsFor("evening")[0]).toBe("evening");
    expect(idsFor("journey").slice(0, 2)).toEqual(["long", "begun"]);
  });

  it("offers all others behind them, the wishes first, and never a finished one", () => {
    expect(idsFor("evening")).toEqual(["evening", "long", "paper", "short", "begun"]);
  });
});
