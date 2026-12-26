import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { keyOfChange, markOf } from "./index.ts";

describe("the mark of a record", () => {
  it("is the same in whatever order the fields stand, at every depth", () => {
    expect(markOf({ a: 1, b: { c: [1, { d: 2, e: 3 }], f: 4 } })).toBe(
      markOf({ b: { f: 4, c: [1, { e: 3, d: 2 }] }, a: 1 }),
    );
  });

  it("does not see a field without a value, which is gone after JSON", () => {
    expect(markOf({ a: 1, b: undefined })).toBe(markOf({ a: 1 }));
  });

  it.each([
    [{ a: 1 }, { a: 2 }],
    [{ a: 1 }, { b: 1 }],
    [{ a: [1, 2] }, { a: [2, 1] }],
    [{ a: "Бодли" }, { a: "Бодлъ" }],
    [{ a: null }, {}],
  ])("tells %j and %j apart", (one, other) => {
    expect(markOf(one)).not.toBe(markOf(other));
  });

  it("is the same after a way through JSON", async () => {
    await fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        expect(markOf(JSON.parse(JSON.stringify(value)))).toBe(markOf(value));
      }),
    );
  });

  it("is kept under the kind and the id", () => {
    expect(keyOfChange("book", "a:b")).toBe("book:a:b");
  });
});
