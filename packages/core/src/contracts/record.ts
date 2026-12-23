// What the app stores: a kind describes its records once, and the same description types them and checks them.
// `zod/mini` and not `zod`: it adds about 5 KB to the first screen instead of about 23 KB (docs/STACK.md).
import * as z from "zod/mini";
import type { Result } from "./result.ts";
import { filledTextField, refusalOf } from "./stored-fields.ts";

/** What every stored record carries. The storage writes both fields; no caller does. */
export interface StoredRecord {
  readonly id: string;
  /** The version of its kind that wrote it. */
  readonly version: number;
}

/** A stored record with the fields of its kind. Fields the kind does not know stay in the object, but not in its type. */
export type Stored<Fields> = StoredRecord & Fields;

/** What a kind of record and a kind of fact have in common. */
interface Kind<Fields> {
  /** Permanent: it is part of the key of every record. */
  readonly name: string;
  /** The number of the storage step that last created or changed this kind. */
  readonly version: number;
  /** The fields this version knows, without `id` and `version`. */
  readonly fields: Readonly<Record<string, z.core.$ZodType>>;
  /**
   * Checks a stored record. Never throws, whatever is stored. A kind whose schema has to wait is a bug, and does throw.
   *
   * @returns The very same object, so that no unknown field is lost at any depth, or the failure: `RECORD_NEWER` when
   * its version is above this one, `RECORD_DAMAGED` for everything else.
   */
  readonly check: (raw: unknown) => Result<Stored<Fields>>;
}

/** A kind of record of which only the latest state is kept, such as the place in a book. */
export interface RecordKind<Fields> extends Kind<Fields> {
  readonly keeps: "latest";
}

/** A kind of fact: every one is kept, none is changed or removed. */
export interface FactKind<Fields> extends Kind<Fields> {
  readonly keeps: "all";
}

/** What JSON can hold. `undefined` stands for an optional field that is left out. */
type Plain =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly Plain[]
  | { readonly [field: string]: Plain };

/** The fields of a kind, each with its schema. `id` and `version` belong to every record and are refused here. */
type Shape = Readonly<Record<string, z.core.$ZodType<unknown, Plain>>> & {
  readonly id?: never;
  readonly version?: never;
};

/** The types of the fields. It is the input side of the schemas, because a record is checked and never converted. */
type FieldsOf<Own extends Shape> = Readonly<z.input<z.ZodMiniObject<Omit<Own, "id" | "version">>>>;

/** What the author of a kind writes down. */
interface KindDescription<Own> {
  readonly name: string;
  readonly version: number;
  readonly fields: Own;
}

function hasVersionAbove(version: number, raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null || !("version" in raw)) return false;
  return typeof raw.version === "number" && raw.version > version;
}

/** Returns what is wrong with a stored record, or `undefined` when it has the form of the schema. */
function findMistake(schema: z.ZodMiniType, raw: unknown): unknown {
  try {
    return schema.safeParse(raw).error;
  } catch (error) {
    // A schema that has to wait is a bug in the kind: reported as a mistake, it would call every record damaged.
    if (error instanceof z.core.$ZodAsyncError) throw error;
    // because `safeParse` can throw on a bad record: out of stack on over 100,000 mistakes, or in a kind's own rule
    return error;
  }
}

function describeKind<Own extends Shape>({
  name,
  version,
  fields,
}: KindDescription<Own>): Kind<FieldsOf<Own>> {
  const schema = z.object({
    ...fields,
    id: filledTextField("id"),
    version: z.literal(version, refusalOf("version", `the number ${String(version)}`)),
  });
  return {
    name,
    version,
    fields,
    check: (raw) => {
      const mistake = findMistake(schema, raw);
      if (mistake !== undefined) {
        const code = hasVersionAbove(version, raw) ? "RECORD_NEWER" : "RECORD_DAMAGED";
        return { ok: false, error: { code, cause: mistake } };
      }
      // because the schema has just checked this very object. Zod's own result is a copy without the unknown fields.
      return { ok: true, value: raw as Stored<FieldsOf<Own>> };
    },
  };
}

/**
 * Describes a kind of record of which only the latest state is kept.
 *
 * @remarks
 * No schema converts a value or fills one in: `check` returns what was stored. A field that is added later is
 * `z.optional`, and whoever reads it supplies the default. `z.strictObject` is never used inside a field, because it
 * would call a record damaged that only has a field from a newer version. Fields built with `filledTextField`,
 * `wholeNumberField` or `refusalOf` name themselves when they are refused.
 *
 * @example
 * export const FILE = defineRecord({
 *   name: "file",
 *   version: 1,
 *   fields: { bytes: wholeNumberField("bytes", { min: 0 }) },
 * });
 */
export function defineRecord<Own extends Shape>(
  description: KindDescription<Own>,
): RecordKind<FieldsOf<Own>> {
  return { ...describeKind(description), keeps: "latest" };
}

/** Describes a kind of fact, of which every one is kept. The rules for its fields are those of {@link defineRecord}. */
export function defineFact<Own extends Shape>(
  description: KindDescription<Own>,
): FactKind<FieldsOf<Own>> {
  return { ...describeKind(description), keeps: "all" };
}
