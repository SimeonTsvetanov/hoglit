// How a record comes out of the storage and goes back in. Every body shares these rules, so an old, a damaged and a
// newer record are treated alike on every device.
import type { Result, Stored, StoredRecord } from "@app/core/contracts";
import { keyPrefixOf } from "./keys.ts";
import type { AnyKind } from "./kind-rules.ts";
import type { RecordList, UnreadRecord } from "./port.ts";
import type { RawRecord, StorageStep } from "./step.ts";

/** What {@link openRecord} needs. */
export interface OpenOptions<Fields> {
  readonly kind: AnyKind<Fields>;
  /** The id in the key. A record that names another one is damaged. */
  readonly id: string;
  /** What the device kept under the key, whatever that is. */
  readonly stored: unknown;
  readonly steps: readonly StorageStep[];
}

/** What {@link makeRecord} needs. */
interface MakeOptions<Fields> {
  readonly kind: AnyKind<Fields>;
  readonly id: string;
  /** What the caller wants to store. Its types can be wrong after a cast, so it is looked at as unknown. */
  readonly fields: unknown;
  /** The record that is stored now, if there is one. What the kind does not know in it stays. */
  readonly before?: object | undefined;
}

/** Returns the value as JSON brings it back: a field that is `undefined` is gone. */
function throughJson(value: StoredRecord): RawRecord {
  // because a JSON object comes back as an object, and its `id` and `version` survive JSON
  return JSON.parse(JSON.stringify(value)) as RawRecord;
}

/** Tells whether a value is a version that a storage step can have written: 1, 2, 3 … */
function isVersion(value: unknown): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

function isRecordWithId(stored: unknown, id: string): stored is RawRecord {
  if (typeof stored !== "object" || stored === null) return false;
  return "id" in stored && stored.id === id && "version" in stored && isVersion(stored.version);
}

function runLaterSteps(
  kindName: string,
  stored: RawRecord,
  steps: readonly StorageStep[],
): RawRecord {
  let record = stored;
  for (const { number, changes } of steps) {
    const change = Object.hasOwn(changes, kindName) ? changes[kindName] : undefined;
    if (change === undefined || number <= record.version) continue;
    record = throughJson({ ...record, ...change(record), id: record.id, version: number });
  }
  return record;
}

/**
 * Brings a stored record to the version of its kind and checks it. Never throws.
 *
 * @returns The record with every field it has, also those the kind does not know; or `RECORD_NEWER` or `RECORD_DAMAGED`.
 * A step that throws found something it could not understand, so that record is damaged too.
 */
export function openRecord<Fields>(options: OpenOptions<Fields>): Result<Stored<Fields>> {
  const { kind, id, stored, steps } = options;
  if (!isRecordWithId(stored, id)) {
    const cause = new Error(
      `Under the key of the "${kind.name}" with the id "${id}" lies something with another id or without a valid version. ` +
        "Find what wrote it, or remove the record.",
    );
    return { ok: false, error: { code: "RECORD_DAMAGED", cause } };
  }
  let record: RawRecord;
  try {
    record = runLaterSteps(kind.name, stored, steps);
  } catch (cause: unknown) {
    return { ok: false, error: { code: "RECORD_DAMAGED", cause } };
  }
  return kind.check(record);
}

/** Opens what a key holds. `undefined` stays `undefined`, because a record that is not there is no failure. */
export function openIfKept<Fields>(
  options: OpenOptions<Fields>,
): Result<Stored<Fields> | undefined> {
  return options.stored === undefined ? { ok: true, value: undefined } : openRecord(options);
}

/** Opens every record of a kind, by full key. One that cannot be opened goes to `unread` and stops no other. */
export function openAll<Fields>(
  kind: AnyKind<Fields>,
  storedByKey: ReadonlyMap<string, unknown>,
  steps: readonly StorageStep[],
): RecordList<Fields> {
  const records: Stored<Fields>[] = [];
  const unread: UnreadRecord[] = [];
  for (const [key, stored] of storedByKey) {
    const id = key.slice(keyPrefixOf(kind.name).length);
    const opened = openRecord({ kind, id, stored, steps });
    if (opened.ok) records.push(opened.value);
    else unread.push({ id, error: opened.error });
  }
  return { records, unread };
}

/**
 * Returns the fields that the kind does not know. In a stored record another version of the app wrote them; in the fields
 * of a caller the name is misspelt.
 */
export function unknownFieldsOf(
  kind: AnyKind<unknown>,
  record: object,
): Readonly<Record<string, unknown>> {
  const known = new Set([...Object.keys(kind.fields), "id", "version"]);
  return Object.fromEntries(Object.entries(record).filter(([field]) => !known.has(field)));
}

/** Tells whether a value is an object as `{ … }` makes it. A list, a date or a map holds its content somewhere else. */
function isPlainObject(value: unknown): value is object {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assertFields(kind: AnyKind<unknown>, fields: unknown): asserts fields is object {
  if (
    typeof fields === "object" &&
    fields !== null &&
    "then" in fields &&
    typeof fields.then === "function"
  ) {
    throw new Error(
      `The fields of a "${kind.name}" came as a promise, and the storage does not wait for them. ` +
        "Wait for the data first, then call the storage with it.",
    );
  }
  // because a list or a date would look like an object without any field, and could be stored as one
  if (!isPlainObject(fields)) {
    throw new Error(
      `A "${kind.name}" needs a plain object, not a list, a date or another value. Put all its fields into one \`{ … }\`.`,
    );
  }
}

/**
 * Makes the record that is stored: the given fields, the stored fields that the kind does not know, id and version.
 * An unknown field keeps its stored value whatever the caller returns, because the caller cannot know what it means.
 *
 * @throws An error when the fields are not ones of the kind. That is a bug of the caller, so nothing may be stored.
 */
export function makeRecord<Fields>(options: MakeOptions<Fields>): StoredRecord {
  const { kind, id, fields, before } = options;
  assertFields(kind, fields);
  const unknownFields = unknownFieldsOf(kind, before ?? {});
  const misspelt = Object.keys(unknownFieldsOf(kind, fields)).find(
    (field) => !Object.hasOwn(unknownFields, field),
  );
  if (misspelt !== undefined) {
    throw new Error(
      `The kind "${kind.name}" has no field "${misspelt}". Correct the name, or add the field to the kind.`,
    );
  }
  const given = { ...fields, ...unknownFields, id, version: kind.version };
  const record = throughJson(given);
  // Both forms are checked, because JSON turns `NaN` and a gap in a list into `null`. `NaN` is a mistake that `null` hides
  // where a field allows it; a gap that a field allows becomes a mistake only as `null`.
  const checkedAsGiven = kind.check(given);
  const checked = checkedAsGiven.ok ? kind.check(record) : checkedAsGiven;
  if (!checked.ok) {
    throw new Error(
      `These fields are not a valid "${kind.name}", so nothing was stored. The cause names each wrong field: ` +
        "correct it where it is made.",
      { cause: checked.error.cause },
    );
  }
  return record;
}
