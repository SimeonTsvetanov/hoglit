// The promise that an old app never damages what a newer one wrote: fields the kind does not know survive, whatever they
// are called and wherever they stand. fast-check makes up the records.
import { defineRecord } from "@app/core/contracts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";

/** Has an object inside the record and objects inside a list, so that unknown fields can stand at three places. */
const diary = defineRecord({
  name: "diary",
  version: 1,
  fields: {
    title: z.string(),
    near: z.optional(z.object({ before: z.string() })),
    marks: z.array(z.object({ page: z.number() })),
  },
});

/** Makes objects with the known fields and, beside them, any others that JSON can hold. */
function withUnknownFields(
  known: Readonly<Record<string, fc.Arbitrary<unknown>>>,
): fc.Arbitrary<Readonly<Record<string, unknown>>> {
  const unknownName = fc.string().filter((name) => !Object.hasOwn(known, name));
  return fc
    .tuple(fc.dictionary(unknownName, fc.jsonValue()), fc.record(known))
    .map(([others, fields]) => ({ ...others, ...fields }));
}

const anyDiary = withUnknownFields({
  id: fc.string({ minLength: 1 }),
  version: fc.constant(diary.version),
  title: fc.string(),
  near: fc.option(withUnknownFields({ before: fc.string() }), { nil: undefined }),
  marks: fc.array(withUnknownFields({ page: fc.integer() })),
});

// When one of these fails, the message holds a seed and a path. `fc.assert(property, { seed, path, endOnFailure: true })`
// runs that case again; copy the record it ends with into record.test.ts.
describe("any stored record", () => {
  it("comes back from its JSON text and from the check unchanged, with every unknown field", async () => {
    await fc.assert(
      fc.property(anyDiary, (written) => {
        // The text is what a storage holds. It is compared, not `written`, because JSON writes -0 as 0.
        const text = JSON.stringify(written);
        const raw: unknown = JSON.parse(text);
        const checked = diary.check(raw);
        expect(checked.ok && checked.value).toBe(raw);
        expect(JSON.stringify(raw)).toBe(text);
      }),
    );
  });

  it("gets an answer and never an exception, whatever one of its fields holds", async () => {
    const anyKnownName = fc.constantFrom("id", "version", ...Object.keys(diary.fields));
    await fc.assert(
      fc.property(anyDiary, anyKnownName, fc.anything(), (written, name, value) => {
        const raw = { ...written, [name]: value };
        const checked = diary.check(raw);
        if (checked.ok) expect(checked.value).toBe(raw);
        else expect(["RECORD_DAMAGED", "RECORD_NEWER"]).toContain(checked.error.code);
      }),
    );
  });
});
