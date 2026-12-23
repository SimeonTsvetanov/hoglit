// Small checks from which every module builds the fields of its kinds. Each refusal is a sentence that names the field
// and says what belongs there. The schema library alone would answer "Invalid input".
import * as z from "zod/mini";

/**
 * A schema of a stored value. What goes in and what comes out have the same type, because a stored record is checked and
 * never converted.
 */
export type StoredField<Value> = z.ZodMiniType<Value, Value>;

/**
 * One schema for each field of `Fields`.
 *
 * @remarks
 * With `satisfies SchemasOf<Session>` a field that is forgotten or misspelt does not compile, nor does a schema that
 * lets through more than the type. One that lets through less does compile, such as a forgotten `z.optional`. It would
 * call good records damaged, so a test has to show a record without each optional field and with each allowed value.
 */
export type SchemasOf<Fields> = {
  readonly [Name in keyof Fields]-?: z.core.$ZodType<unknown, Fields[Name]>;
};

/** The limits of a whole number, both included. */
interface Limits {
  readonly min: number;
  /** When it is left out: the largest whole number that JavaScript holds exactly. */
  readonly max?: number;
}

/** Returns the sentence of a refused field: what is wrong, and what to do. */
export function refusalOf(field: string, form: string): string {
  return `"${field}" has to be ${form}. Correct it where the record is made.`;
}

/** Describes a field with a whole number, such as a count or a time in milliseconds. */
export function wholeNumberField(
  field: string,
  { min, max = Number.MAX_SAFE_INTEGER }: Limits,
): StoredField<number> {
  const refusal = refusalOf(field, `a whole number from ${String(min)} to ${String(max)}`);
  return z.int(refusal).check(z.gte(min, refusal), z.lte(max, refusal));
}

/** Describes a field with a text that is not empty, such as an id or a name. */
export function filledTextField(field: string): StoredField<string> {
  const refusal = refusalOf(field, "a text that is not empty");
  return z.string(refusal).check(z.minLength(1, refusal));
}
