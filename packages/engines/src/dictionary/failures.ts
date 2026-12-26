// The failures of this engine. What a reader reads of them stands in the words of `feature.lookup`.
import type { Result } from "@app/core/contracts";

/** Answers that these files are no dictionary, or a broken one. */
export function failNotTaken(names: readonly string[], cause: unknown): Result<never> {
  return { ok: false, error: { code: "DICTIONARY_NOT_TAKEN", values: { names }, cause } };
}

/** Answers that a dictionary on the device cannot be read any more. */
export function failDamaged(cause: unknown): Result<never> {
  return { ok: false, error: { code: "DICTIONARY_DAMAGED", cause } };
}
