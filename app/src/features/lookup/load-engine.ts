// Brings the part of the app that reads dictionaries. It is kept on a device from its first use on.
import type { Result } from "@app/core/contracts";
import { type DictionaryReader, loadDictionaryReader } from "@app/engines/dictionary";

/** Loads it, or says that it did not come. */
export const loadEngine = (): Promise<Result<DictionaryReader>> =>
  loadDictionaryReader().then(
    (value) => ({ ok: true, value }),
    (cause: unknown) => ({ ok: false, error: { code: "DICTIONARY_NOT_LOADED", cause } }),
  );
