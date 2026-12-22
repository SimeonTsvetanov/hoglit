// Which fields a kind may have is checked by the compiler: `pnpm typecheck` compiles this file, and a line under
// `@ts-expect-error` that starts to compile fails the build.
import {
  defineFact,
  defineRecord,
  type ErrorCode,
  type FactKind,
  type RecordKind,
  type Result,
} from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";
import * as z from "zod/mini";

const place = defineRecord({
  name: "place",
  version: 2,
  fields: {
    chapter: z.number(),
    near: z.optional(z.object({ before: z.string() })),
  },
});
const finished = defineFact({ name: "finished", version: 1, fields: { bookId: z.string() } });

/** The code of a failed check, or `undefined` when it passed. */
const codeOf = (checked: Result<unknown>): ErrorCode | undefined =>
  checked.ok ? undefined : checked.error.code;

describe("a kind", () => {
  it("says what it was described with, and how much of it is kept", () => {
    expect(place).toMatchObject({ name: "place", version: 2, keeps: "latest" });
    expect(finished).toMatchObject({ name: "finished", version: 1, keeps: "all" });
    expect(Object.keys(place.fields)).toEqual(["chapter", "near"]);
  });

  it("types its records from the schemas", () => {
    expectTypeOf(finished).toEqualTypeOf<FactKind<{ readonly bookId: string }>>();
    expectTypeOf(place).toExtend<RecordKind<{ readonly chapter: number }>>();
    expectTypeOf(place).not.toExtend<RecordKind<{ readonly chapter: string }>>();
  });

  it("refuses the fields that belong to every record", () => {
    // @ts-expect-error -- the storage writes the id
    defineRecord({ name: "x", version: 1, fields: { id: z.string() } });
    // @ts-expect-error -- the storage writes the version
    defineFact({ name: "x", version: 1, fields: { version: z.number() } });
  });

  it("refuses a field that JSON cannot hold, at any depth", () => {
    // @ts-expect-error -- a date comes back from JSON as a text
    defineRecord({ name: "x", version: 1, fields: { at: z.date() } });
    // @ts-expect-error -- a set comes back as an empty object
    defineFact({ name: "x", version: 1, fields: { tags: z.set(z.string()) } });
    // @ts-expect-error -- the same date, one level down
    defineRecord({ name: "x", version: 1, fields: { deep: z.object({ at: z.date() }) } });
  });
});

describe("checking a stored record", () => {
  it("returns the very same object, with the fields it does not know at every depth", () => {
    const raw = {
      id: "e1",
      version: 2,
      chapter: 3,
      near: { before: "the sea", after: "and" },
      colour: "red",
    };
    const untouched: unknown = JSON.parse(JSON.stringify(raw));
    const checked = place.check(raw);
    expect(checked.ok && checked.value).toBe(raw);
    expect(raw).toEqual(untouched);
  });

  it("accepts a record without an optional field, and does not fill it in", () => {
    const raw = { id: "e1", version: 2, chapter: 3 };
    expect(place.check(raw)).toEqual({ ok: true, value: { id: "e1", version: 2, chapter: 3 } });
  });

  it("checks a fact in the same way", () => {
    expect(codeOf(finished.check({ id: "f1", version: 1, bookId: "b1" }))).toBeUndefined();
    expect(codeOf(finished.check({ id: "f1", version: 1 }))).toBe("RECORD_DAMAGED");
  });

  it("calls a record newer when its version is above the kind's, whatever its fields are", () => {
    expect(codeOf(place.check({ id: "e1", version: 3, chapter: 3 }))).toBe("RECORD_NEWER");
    expect(codeOf(place.check({ id: "e1", version: 3, chapter: "three" }))).toBe("RECORD_NEWER");
  });

  it.each([
    ["a field of the wrong type", { id: "e1", version: 2, chapter: "3" }],
    ["a wrong field one level down", { id: "e1", version: 2, chapter: 3, near: { before: 1 } }],
    ["a missing field", { id: "e1", version: 2 }],
    ["no id", { version: 2, chapter: 3 }],
    ["an empty id", { id: "", version: 2, chapter: 3 }],
    ["no version", { id: "e1", chapter: 3 }],
    [
      "an older version, which a storage step should have moved",
      { id: "e1", version: 1, chapter: 3 },
    ],
    ["a version that is a text", { id: "e1", version: "3", chapter: 3 }],
    ["a list", [3]],
    ["a text", "place"],
    ["null", null],
    ["nothing", undefined],
  ])("calls a record damaged and does not throw: %s", (_what, raw) => {
    expect(codeOf(place.check(raw))).toBe("RECORD_DAMAGED");
  });

  it("keeps what the check found, for whoever looks for the bug", () => {
    const checked = place.check({ id: "e1", version: 2, chapter: "3" });
    expect(checked.ok ? undefined : checked.error.cause).toMatchObject({
      issues: [{ path: ["chapter"] }],
    });
  });
});
