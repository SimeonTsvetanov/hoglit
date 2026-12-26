// The part of a storage body that touches the device, and how its failures reach the reader. A new body writes only a
// `StorageDevice`; create-storage.ts makes the port from it.
import type { Result, StoredRecord } from "@app/core/contracts";
import type { Claim } from "./port.ts";

/** What to keep, by full key. `undefined` removes what is there; a key that is not named stays as it is. */
export type Writes = ReadonlyMap<string, StoredRecord | undefined>;

/**
 * Keeps plain records by key. It knows nothing of kinds, versions or checks.
 *
 * @remarks
 * Every call waits by itself until the device is ready, gives out copies, and rejects with the device's own error when
 * the device refuses. A full disk is an error with the name `QuotaExceededError`: when a database hides it inside another
 * error, the device takes it out.
 */
export interface StorageDevice {
  /** Reads what is kept under a key; `undefined` when nothing is. */
  readonly get: (key: string) => Promise<unknown>;
  /**
   * Reads everything whose key begins with the prefix, by full key, as it all was at one moment.
   *
   * @param keyPrefix - One of `keys.ts`. It ends with a colon: call {@link assertPrefix}, because a database finds nothing
   * under an empty one and says nothing either.
   */
  readonly getAll: (keyPrefix: string) => Promise<ReadonlyMap<string, unknown>>;
  /**
   * Reads and writes records in one step that no other write can interrupt, not even one from a second tab.
   *
   * `next` gets what is kept under each of the keys, `undefined` where nothing is, and returns at once what to write. It
   * never throws. Call it exactly once, because it runs code of the caller. All of it is written or nothing: when the
   * device refuses, what was kept before is still there.
   *
   * @param keys - `"all"` for every key that is kept.
   */
  readonly replace: (
    keys: readonly string[] | "all",
    next: (kept: ReadonlyMap<string, unknown>) => Writes,
  ) => Promise<void>;
  /** Removes what is kept under a key, if anything is. */
  readonly remove: (key: string) => Promise<void>;
  /** Takes a name that one window at a time can have, see `claim` of the port. It is no key: nothing is kept under it. */
  readonly claim: (name: string) => Promise<Claim | undefined>;
}

/** Refuses a prefix that no function of `keys.ts` has made. */
export function assertPrefix(keyPrefix: string): void {
  if (keyPrefix.endsWith(":")) return;
  throw new Error(
    `"${keyPrefix}" is no beginning of a key: take EVERY_KEY or keyPrefixOf from keys.ts, which end with a colon.`,
  );
}

/** The name the web standards give to the error of a full disk. */
export const FULL_DISK_ERROR = "QuotaExceededError";

function isFullDisk(cause: unknown): boolean {
  return (
    typeof cause === "object" && cause !== null && "name" in cause && cause.name === FULL_DISK_ERROR
  );
}

/** Runs one call of the device. A refusal becomes a failure the reader can be told about, with its error as the cause. */
export async function attempt<Value>(call: () => Promise<Value>): Promise<Result<Value>> {
  try {
    return { ok: true, value: await call() };
  } catch (cause: unknown) {
    const code = isFullDisk(cause) ? "STORAGE_FULL" : "STORAGE_BLOCKED";
    return { ok: false, error: { code, cause } };
  }
}
