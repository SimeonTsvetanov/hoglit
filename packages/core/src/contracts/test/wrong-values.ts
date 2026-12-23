// Puts a wrong value into one field of a good record and says which fields the check then names.
import type { FactKind, RecordKind } from "@app/core/contracts";
import * as z from "zod/mini";
import { assertEqual } from "./assertions.ts";

/** The sentence after the name of the field, as `refusalOf` writes it. */
const REFUSAL = /^ has to be .+\. Correct it where .+\.$/;

/** One field that a check refused. */
interface Mistake {
  /** The names of the fields that lead to it, without the positions in a list: `outline.chapters.words`. */
  readonly field: string;
  readonly sentence: string;
}

/**
 * Lists a table of wrong values, one row for each: the field, and what stands in it.
 *
 * @param table - By the name of a field, values that it must not hold.
 * @param parent - The path to these fields, when they do not stand in the record itself.
 */
export function listWrongValues(
  table: Readonly<Record<string, readonly unknown[]>>,
  parent = "",
): (readonly [path: string, value: unknown])[] {
  return Object.entries(table).flatMap(([field, values]) =>
    values.map((value) => [`${parent}${field}`, value] as const),
  );
}

/** Returns a copy of `target` in which the field at `path`, such as `outline.chapters.0.words`, has another value. */
export function putInto(target: unknown, path: string, value: unknown): unknown {
  const [name = "", ...rest] = path.split(".");
  const change = (old: unknown): unknown =>
    rest.length === 0 ? value : putInto(old, rest.join("."), value);
  if (Array.isArray(target)) {
    return target.map((item: unknown, i) => (String(i) === name ? change(item) : item));
  }
  const fields = new Map<string, unknown>(Object.entries(target ?? {}));
  return Object.fromEntries(fields.set(name, change(fields.get(name))));
}

/** Returns what the kind refuses in a record; empty when the record is good. */
export function findMistakes(
  kind: RecordKind<unknown> | FactKind<unknown>,
  raw: unknown,
): readonly Mistake[] {
  const checked = kind.check(raw);
  if (checked.ok) return [];
  const { cause } = checked.error;
  if (!(cause instanceof z.core.$ZodError)) {
    throw new Error("The check failed without naming a field; see the cause.", { cause });
  }
  return cause.issues.map(({ path, message }) => ({
    field: path.filter((step) => typeof step === "string").join("."),
    sentence: message,
  }));
}

/** Makes sure that the kind refuses the record for this one field, in a sentence that begins with its name. */
export function assertRefused(
  kind: RecordKind<unknown> | FactKind<unknown>,
  raw: unknown,
  path: string,
): void {
  const field = path.replaceAll(/\.\d+/g, "");
  // because a value can break two limits of its field at once, and then the same sentence comes twice
  const mistakes = new Map(findMistakes(kind, raw).map((mistake) => [mistake.field, mistake]));
  assertEqual([...mistakes.keys()], [field], "The list of refused fields");
  const sentence = mistakes.get(field)?.sentence ?? "";
  const name = `"${field}"`;
  if (sentence.startsWith(name) && REFUSAL.test(sentence.slice(name.length))) return;
  throw new Error(`The refusal of ${name} has another form than refusalOf gives it: ${sentence}`);
}
