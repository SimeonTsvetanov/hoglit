// Made-up records with fields that this version of the app does not know, for the property tests.
import * as fc from "fast-check";

/** Makes objects with the known fields and, beside them, any others that JSON can hold. */
export function withUnknownFields(
  known: Readonly<Record<string, fc.Arbitrary<unknown>>>,
): fc.Arbitrary<Readonly<Record<string, unknown>>> {
  const unknownName = fc.string().filter((name) => !Object.hasOwn(known, name));
  return fc
    .tuple(fc.dictionary(unknownName, fc.jsonValue()), fc.record(known))
    .map(([others, fields]) => ({ ...others, ...fields }));
}
