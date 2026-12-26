import { describe, expect, it } from "vitest";
import { divideChanges, findChanges, GONE, type HeldRecords, markOf } from "./index.ts";

const record = (id: string, more: object = {}) => ({ id, version: 1, ...more });
const held = (changes: Partial<HeldRecords> = {}): HeldRecords => ({
  kind: "book",
  records: [],
  unread: [],
  ...changes,
});

describe("what is new on a device", () => {
  it("is everything before the first time", () => {
    const one = record("a");
    expect(findChanges([held({ records: [one] })], {})).toEqual([
      { kind: "book", id: "a", record: one },
    ]);
  });

  it("is nothing when all is as both sides know it", () => {
    const one = record("a");
    expect(findChanges([held({ records: [one] })], { "book:a": markOf(one) })).toEqual([]);
  });

  it("is a record that has changed", () => {
    const now = record("a", { isFinished: true });
    const marks = { "book:a": markOf(record("a", { isFinished: false })) };
    expect(findChanges([held({ records: [now] })], marks)).toEqual([
      { kind: "book", id: "a", record: now },
    ]);
  });

  it("is no fact that both sides have, whatever number the other one gave its book", () => {
    const facts = held({ kind: "session", areFacts: true, records: [record("a")] });
    expect(findChanges([facts], { "session:a": "another" })).toEqual([]);
    expect(findChanges([facts], { "session:a": GONE })).toHaveLength(1);
    expect(findChanges([facts], {})).toHaveLength(1);
  });

  it("is that a record was deleted, once", () => {
    expect(findChanges([held()], { "book:a:b": "1" })).toEqual([
      { kind: "book", id: "a:b", record: null },
    ]);
    expect(findChanges([held()], { "book:a:b": GONE })).toEqual([]);
  });

  it("is not that a record was deleted when only nobody can read it", () => {
    expect(findChanges([held({ unread: ["a"] })], { "book:a": "1" })).toEqual([]);
  });

  it("says nothing of a kind that this version does not know", () => {
    expect(findChanges([held()], { "dream:a": "1" })).toEqual([]);
  });
});

describe("the pieces", () => {
  const changes = ["a", "b", "c", "d", "e"].map((id) => ({ kind: "book", id, record: null }));
  const sizeOfOne = JSON.stringify(changes[0]).length + 1;
  const measure = (text: string): number => text.length;
  const idsOf = (limits: { readonly most: number; readonly bytes: number }) =>
    divideChanges(changes, { ...limits, measure }).map((piece) => piece.map(({ id }) => id));

  it("hold no more records than allowed, and all of them in their order", () => {
    expect(idsOf({ most: 2, bytes: 10_000 })).toEqual([["a", "b"], ["c", "d"], ["e"]]);
  });

  it("are no larger than allowed", () => {
    expect(idsOf({ most: 100, bytes: sizeOfOne * 3 })).toEqual([
      ["a", "b", "c"],
      ["d", "e"],
    ]);
  });

  it("leave out what is too large for any piece", () => {
    const large = { kind: "book", id: "large", record: record("large", { text: "x".repeat(500) }) };
    const pieces = divideChanges([large, ...changes], { most: 100, bytes: 400, measure });
    expect(pieces.flat()).toEqual(changes);
  });
});
