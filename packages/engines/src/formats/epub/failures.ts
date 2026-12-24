// The three reasons why an EPUB does not open, each with its code. What is wrong in detail goes along as the cause: for
// whoever looks for the bug, never for the reader.
import type { Result } from "@app/core/contracts";

/** Makes the failure of a file that is not a whole book. */
export function failDamaged(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_DAMAGED", cause } };
}

/** Makes the failure of a book that only its seller can open. */
export function failLocked(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_LOCKED", cause } };
}

/** Makes the failure of a book over one of the `EPUB_LIMITS`. */
export function failTooLarge(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_TOO_LARGE", cause } };
}
