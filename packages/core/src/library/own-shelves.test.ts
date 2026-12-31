import { describe, expect, it } from "vitest";
import { findShelfNamed, newestShelfFirst, withBook, withoutBook } from "./own-shelves.ts";
import { OWN_SHELF, type OwnShelf } from "./records.ts";

const shelf = (name: string, fields: Partial<OwnShelf> = {}) => ({
  id: name,
  version: OWN_SHELF.version,
  name,
  madeAt: 1,
  books: [],
  ...fields,
});

describe("a shelf of the reader", () => {
  it("has a name, and may be empty", () => {
    expect(OWN_SHELF.check(shelf("За морето")).ok).toBe(true);
    expect(OWN_SHELF.check(shelf("")).ok).toBe(false);
    expect(OWN_SHELF.check({ ...shelf("a"), books: [7] }).ok).toBe(false);
  });

  it("takes a book in front, or at the place it had, and holds it once", () => {
    expect(withBook(["a", "b"], "c")).toEqual(["c", "a", "b"]);
    expect(withBook(["a", "b"], "c", 1)).toEqual(["a", "c", "b"]);
    expect(withBook(["a", "b"], "b")).toEqual(["b", "a"]);
    expect(withoutBook(["a", "b"], "a")).toEqual(["b"]);
  });

  it("is found by its name, whatever the capitals and the quotation marks", () => {
    const shelves = [shelf("За морето"), shelf("!!!"), shelf("???")];
    expect(findShelfNamed(shelves, " „за МОРЕТО“ ")?.id).toBe("За морето");
    expect(findShelfNamed(shelves, "???")?.id).toBe("???");
    expect(findShelfNamed(shelves, "За планината")).toBeUndefined();
  });

  it("stands before those that were made earlier", () => {
    const shelves = [shelf("old"), shelf("new", { madeAt: 9 }), shelf("older", { madeAt: 0 })];
    expect(newestShelfFirst(shelves).map(({ id }) => id)).toEqual(["new", "old", "older"]);
  });
});
