// How work reports a failure that is expected, such as a full disk, without throwing.
import type { ErrorCode } from "./errors.ts";

/** Why expected work failed. */
export interface Failure {
  /** For the reader: the code leads to a sentence and a next step. */
  readonly code: ErrorCode;
  /** For whoever looks for the bug: the error that was caught, or what the check found. Never shown to the reader. */
  readonly cause?: unknown;
}

/**
 * The outcome of work that can fail for a reason the reader may meet. A bug is thrown, never returned.
 *
 * @example
 * const found = await storage.read(PLACE, editionId);
 * if (!found.ok) return showFailure(found.error);
 * openAt(found.value);
 */
export type Result<Value> =
  { readonly ok: true; readonly value: Value } | { readonly ok: false; readonly error: Failure };
