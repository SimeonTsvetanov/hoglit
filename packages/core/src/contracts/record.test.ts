// Which fields a kind may have is checked by the compiler: `pnpm typecheck` compiles this file, and a line under
// `@ts-expect-error` that starts to compile fails the build.
import {
  defineFact,
  defineRecord,
  type ErrorCode,
  type FactKind,
  type RecordKind,
  type Result,
  type Stored,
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

  it("types what a check returns: the known fields, the id and the version, and nothing else", () => {
    const checked = finished.check({ id: "f1", version: 1, bookId: "b1", colour: "red" });
    if (!checked.ok) {
      throw new Error("check refused a good record; see the cause", { cause: checked.error });
    }
    expectTypeOf(checked.value).toEqualTypeOf<Stored<{ readonly bookId: string }>>();
    // @ts-expect-error -- the field is there, but this version of the kind does not know it
    expect(checked.value.colour).toBe("red");
  });

  it("refuses the fields that belong to every record", () => {
    // @ts-expect-error -- the storage writes the id
    const ownId = defineRecord({ name: "x", version: 1, fields: { id: z.optional(z.string()) } });
    // Where a type was bypassed, the rule for every record still wins over the kind's own.
    expect(codeOf(ownId.check({ version: 1 }))).toBe("RECORD_DAMAGED");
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

  it("returns what is stored, even when a schema converts a value or fills one in", () => {
    const kind = defineRecord({
      name: "careless",
      version: 1,
      fields: {
        pages: z.pipe(z.string(), z.transform(Number)),
        colour: z._default(z.string(), "red"),
      },
    });
    const checked = kind.check({ id: "c1", version: 1, pages: "12" });
    if (!checked.ok) {
      throw new Error("check refused a good record; see the cause", { cause: checked.error });
    }
    expect(checked.value).toEqual({ id: "c1", version: 1, pages: "12" });
    expectTypeOf(checked.value.pages).toEqualTypeOf<string>();
    expectTypeOf(checked.value.colour).toEqualTypeOf<string | undefined>();
  });

  it("checks a fact in the same way", () => {
    expect(codeOf(finished.check({ id: "f1", version: 1, bookId: "b1" }))).toBeUndefined();
    expect(codeOf(finished.check({ id: "f1", version: 1 }))).toBe("RECORD_DAMAGED");
    expect(codeOf(finished.check({ id: "f1", version: 2, bookId: "b1" }))).toBe("RECORD_NEWER");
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

  // Zod runs out of stack on them. One such record must not hide the others of a list.
  it("answers for a record with more mistakes than the schema library can report", () => {
    const pages = defineRecord({ name: "x", version: 1, fields: { pages: z.array(z.number()) } });
    const wrongPages = Array.from({ length: 200_000 }, () => "one");
    expect(codeOf(pages.check({ id: "e1", version: 1, pages: wrongPages }))).toBe("RECORD_DAMAGED");
    expect(codeOf(pages.check({ id: "e1", version: 2, pages: wrongPages }))).toBe("RECORD_NEWER");
  });

  it("calls a record damaged when a rule of the kind throws on it, and keeps the error", () => {
    const answer = defineRecord({
      name: "answer",
      version: 1,
      fields: { text: z.string().check(z.refine((text) => JSON.parse(text) !== null)) },
    });
    const checked = answer.check({ id: "a1", version: 1, text: "{" });
    expect(checked).toMatchObject({ ok: false, error: { code: "RECORD_DAMAGED" } });
    expect(checked.ok ? undefined : checked.error.cause).toBeInstanceOf(SyntaxError);
  });

  it("throws for a kind whose rule has to wait, instead of calling every record damaged", () => {
    const slowRule = z.refine(() => Promise.resolve(true));
    const slow = defineRecord({
      name: "slow",
      version: 1,
      fields: { title: z.string().check(slowRule) },
    });
    expect(() => slow.check({ id: "s1", version: 1, title: "Dune" })).toThrow(
      z.core.$ZodAsyncError,
    );
  });

  it("keeps what the check found, for whoever looks for the bug", () => {
    const checked = place.check({ id: "e1", version: 2, chapter: "3" });
    expect(checked.ok ? undefined : checked.error.cause).toMatchObject({
      issues: [{ path: ["chapter"] }],
    });
  });
});
