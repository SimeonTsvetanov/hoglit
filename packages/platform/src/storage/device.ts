// The part of a storage body that touches the device, and how its failures reach the reader. A new body writes only a
// `StorageDevice`; create-storage.ts makes the port from it.
import type { Result, StoredRecord } from "@app/core/contracts";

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
  /** Reads everything whose key begins with the prefix, by full key, as it all was at one moment. */
  readonly getAll: (keyPrefix: string) => Promise<ReadonlyMap<string, unknown>>;
  /**
   * Reads and writes one record in one step that no other write can interrupt, not even one from a second tab.
   *
   * `next` gets what is kept, or `undefined`, and returns at once what to keep instead; `undefined` leaves everything as
   * it is. It never throws. Call it exactly once, because it runs code of the caller. When the write is refused, what was
   * kept before is still there.
   */
  readonly replace: (
    key: string,
    next: (kept: unknown) => StoredRecord | undefined,
  ) => Promise<void>;
  /** Removes what is kept under a key, if anything is. */
  readonly remove: (key: string) => Promise<void>;
}

/** The name the web standards give to the error of a full disk. */
const FULL_DISK_ERROR = "QuotaExceededError";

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
