// The door of engine.dictionary, imported as "@app/engines/dictionary". What others may use is named here, one by one.
import type * as Reader from "./dictionary-reader.ts";

export type { DictionaryFile, NewDictionary } from "./add-dictionary.ts";
export type { Line, LinePart } from "./lines.ts";
export { engineDictionary } from "./module.ts";
export type { NamedFile } from "./named-files.ts";
export type { Meaning, OpenDictionary } from "./open-dictionary.ts";

/** What reads dictionaries. */
export type DictionaryReader = typeof Reader;

/** Loads it. Rejects when it does not come, as `import` does. */
export const loadDictionaryReader = (): Promise<DictionaryReader> =>
  import("./dictionary-reader.ts");
