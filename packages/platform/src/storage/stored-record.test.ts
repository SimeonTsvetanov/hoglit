import { defineFact, defineRecord } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import type { StorageStep } from "./step.ts";
import { makeRecord, openRecord } from "./stored-record.ts";

const place = defineRecord({ name: "place", version: 2, fields: { part: z.number() } });
const steps: readonly StorageStep[] = [
  { number: 1, creates: { place: "latest" }, changes: {} },
  { number: 2, creates: {}, changes: { place: () => ({ part: 1 }) } },
];

describe("opening a stored record", () => {
  it("runs the later steps on what has the form of a record", () => {
    const opened = openRecord({ kind: place, id: "a", stored: { id: "a", version: 1 }, steps });
    expect(opened).toEqual({ ok: true, value: { id: "a", version: 2, part: 1 } });
  });

  it("does not let a step set the id or the version", () => {
    const greedy: StorageStep = {
      number: 2,
      creates: {},
      changes: { place: () => ({ id: "other", version: 99, part: 1 }) },
    };
    const stored = { id: "a", version: 1 };
    const opened = openRecord({ kind: place, id: "a", stored, steps: [greedy] });
    expect(opened).toEqual({ ok: true, value: { id: "a", version: 2, part: 1 } });
  });

  it.each([
    ["a version that is a text", { id: "a", version: "1" }],
    ["no version", { id: "a" }],
    ["a version below the first", { id: "a", version: 0 }],
    ["a version between two steps", { id: "a", version: 1.5 }],
    ["another id than its key", { id: "b", version: 1 }],
    ["no id", { version: 1 }],
    ["no fields at all", "place"],
    ["nothing", null],
  ])("calls it damaged before any step can repair it: %s", (_what, stored) => {
    const opened = openRecord({ kind: place, id: "a", stored, steps });
    expect(opened).toMatchObject({ ok: false, error: { code: "RECORD_DAMAGED" } });
  });
});

describe("making the record to store", () => {
  const note = defineRecord({ name: "note", version: 1, fields: { text: z.optional(z.string()) } });

  // Each has no field of its own, so without this rule it would be stored as a record without fields.
  it.each([
    ["a list", []],
    ["a date", new Date(0)],
    ["a map", new Map([["text", "x"]])],
    ["a text", "x"],
    ["nothing", null],
  ])("throws for %s in place of the fields", (_what, fields) => {
    expect(() => makeRecord({ kind: note, id: "a", fields })).toThrow(
      'A "note" needs a plain object',
    );
  });

  it("names the wrong field in the cause", () => {
    let thrown: unknown;
    try {
      makeRecord({ kind: note, id: "a", fields: { text: 7 } });
    } catch (bug: unknown) {
      thrown = bug;
    }
    expect(thrown).toMatchObject({ cause: { issues: [{ path: ["text"] }] } });
  });

  // A fact is added and never changed, so the way out may not be the one of a record only.
  it("tells who hands over a promise what to do, also for a fact", () => {
    const finish = defineFact({ name: "finish", version: 1, fields: { bookId: z.string() } });
    const fields = Promise.resolve({ bookId: "b" });
    expect(() => makeRecord({ kind: finish, id: "f", fields })).toThrow(
      "Wait for the data first, then call the storage with it.",
    );
  });
});
