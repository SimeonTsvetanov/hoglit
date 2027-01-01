// The failure that only this engine has.
import type { Result } from "@app/core/contracts";

/** Makes the failure of an old file of Office that holds a table or slides, or of a document from before Word 97. */
export function failOldOffice(cause: unknown): Result<never> {
  return { ok: false, error: { code: "FORMAT_OLD_OFFICE", cause } };
}
