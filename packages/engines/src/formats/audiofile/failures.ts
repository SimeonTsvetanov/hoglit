// Why a recording does not open, each with its code. What is wrong in detail goes along as the cause: for whoever looks for the
// bug, never for the reader.
import type { Failure, Result } from "@app/core/contracts";

/** Makes the failure of a file that is no whole recording. */
export function failDamaged(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_DAMAGED", cause } };
}

/** Makes the failure of a recording that only its seller can open. */
export function failLocked(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_LOCKED", cause } };
}

/** Makes the failure of a recording over one of the `SOUND_LIMITS`. */
export function failTooLarge(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_TOO_LARGE", cause } };
}

/** Carries the failure of a file through an outside package, which knows only thrown errors. */
export class UnreadableFile extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super(`The file cannot be read: ${failure.code}.`);
    this.failure = failure;
  }
}

/** Makes the failure of what an outside package threw: that of the file when it could not be read, else damage. */
export function failWith(cause: unknown): Result<never> {
  return cause instanceof UnreadableFile ? { ok: false, error: cause.failure } : failDamaged(cause);
}
