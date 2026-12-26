// The reasons why a book does not open, each with its code. What is wrong in detail goes along as the cause: for
// whoever looks for the bug, never for the reader.
import type { Failure, Result } from "@app/core/contracts";

/** Makes the failure of a file that is not a whole book. */
export function failDamaged(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_DAMAGED", cause } };
}

/** Makes the failure of a book that only its seller can open. */
export function failLocked(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_LOCKED", cause } };
}

/** Makes the failure of a file that its owner has locked with a password. */
export function failWithPassword(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_PASSWORD", cause } };
}

/** Makes the failure of an archive that holds no book, or that is packed in a way that the app does not know. */
export function failNotUnpacked(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_NOT_UNPACKED", cause } };
}

/** Makes the failure of a book over one of the limits of its format. */
export function failTooLarge(cause: unknown): Result<never> {
  return { ok: false, error: { code: "READER_FILE_TOO_LARGE", cause } };
}

/** Tells a part of a book that is broken, or too large, from a book whose file cannot be reached any more. */
export function isDamage({ code }: Failure): boolean {
  return code === "READER_FILE_DAMAGED" || code === "READER_FILE_TOO_LARGE";
}
