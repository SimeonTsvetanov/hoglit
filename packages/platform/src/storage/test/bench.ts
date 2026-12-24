// What the storage kit is given to work with, and the form of its checks.
import type { KitCheck } from "@app/core/contracts";
import type { StorageBody } from "../eraser-port.ts";
import type { SavedCopy, StorageStep } from "../step.ts";

/** Why a device can refuse to write. */
type RefusalReason = "STORAGE_FULL" | "STORAGE_BLOCKED";

/** What the test of a body offers the kit: one device, empty at first. */
export interface StorageBench {
  /** Opens the storage. Opened again, it is the app after a restart or in a second tab. */
  readonly open: (steps: readonly StorageStep[]) => StorageBody;
  /** Puts records in place as they are, as if another version of the app had left them. */
  readonly restore: (copy: SavedCopy) => Promise<void>;
  /**
   * From now on the device refuses to write, for this reason: every `change`, `add` and `turnInto` fails, and every `erase`
   * that leaves something. Reading works.
   *
   * @param after - How many records it still takes before that; none when it is left out.
   */
  readonly refuseWrites: (reason: RefusalReason, after?: number) => void;
  /** Lists every name used outside the body: full keys, databases, folders. */
  readonly names: () => Promise<readonly string[]>;
}

/** Returns the error with which a browser refuses for this reason. */
export function deviceError(reason: RefusalReason): DOMException {
  const name = reason === "STORAGE_FULL" ? "QuotaExceededError" : "SecurityError";
  return new DOMException("Refused by the bench", name);
}

/** One promise of a storage body. */
export type StorageCheck = KitCheck<StorageBench>;

/**
 * Writes down one promise.
 *
 * It is a function and not a plain object, because lint asks for written types on a function inside an exported object;
 * as an argument its types are known.
 *
 * @param promise - One English sentence without its subject, which is always the body.
 * @param run - Rejects when the body on the bench breaks the promise.
 */
export function storageCheck(
  promise: string,
  run: (bench: StorageBench) => Promise<void>,
): StorageCheck {
  return { promise, run };
}
