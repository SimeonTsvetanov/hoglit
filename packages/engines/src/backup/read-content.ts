// What the two texts of a backup have to look like. They come out of a file that anybody can have changed, so nothing about them is
// certain. The records themselves are judged by the storage, which knows their kinds.
import { INTERNAL_ID } from "@app/core/contracts";

/** What a backup says of itself. */
export interface About {
  /** The form of the file, from 1. */
  readonly form: number;
  /** Milliseconds since 1970. */
  readonly madeAt: number;
  readonly appVersion: string;
}

/** What a file names itself as. A ZIP without this name is something else. */
export const WHAT = `${INTERNAL_ID}.backup`;

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads what a file says of itself; `undefined` when it is no backup of this app. */
export function readAbout(value: unknown): About | undefined {
  if (!isObject(value) || value["what"] !== WHAT) return undefined;
  const { form, madeAt, appVersion } = value;
  const isRight =
    Number.isSafeInteger(form) &&
    Number(form) >= 1 &&
    Number.isSafeInteger(madeAt) &&
    Number(madeAt) >= 0;
  if (!isRight || typeof appVersion !== "string") return undefined;
  return { form: Number(form), madeAt: Number(madeAt), appVersion };
}

/** Reads the lists of records by the name of their kind; `undefined` when they are none. */
export function readRecords(value: unknown): ReadonlyMap<string, readonly unknown[]> | undefined {
  if (!isObject(value)) return undefined;
  const lists = new Map<string, readonly unknown[]>();
  for (const [kind, records] of Object.entries(value)) {
    if (!Array.isArray(records)) return undefined;
    lists.set(kind, records);
  }
  return lists;
}
