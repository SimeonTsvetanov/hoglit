// The texts loaded so far, of every module and in every language used since the start.
import type { AppLanguage, WordFile, WordFiles } from "@app/core/contracts";

/** Keeps texts by the word files they came from. A file that did not load is asked for again at the next call. */
export interface LoadedTexts {
  /** Returns the texts of a module once they are loaded. */
  readonly find: <Key extends string>(
    files: WordFiles<Key>,
    language: AppLanguage,
  ) => WordFile<Key> | undefined;
  /** Loads the texts of a module in one language, unless they are here. */
  readonly load: (files: WordFiles, language: AppLanguage) => Promise<void>;
  /** Says whether a module that has asked for its texts, in whatever language, lacks them in this one. */
  readonly lacks: (language: AppLanguage) => boolean;
  /** Loads the texts of every module that lacks them now. One that asks meanwhile is not among them. */
  readonly loadMissing: (language: AppLanguage) => Promise<void>;
}

/** Begins without any text. */
export function createLoadedTexts(): LoadedTexts {
  // A module joins with its first `load`, also when that fails: a new language has to come for it too.
  const texts = new Map<WordFiles, Map<AppLanguage, WordFile>>();

  async function load(files: WordFiles, language: AppLanguage): Promise<void> {
    const ofModule = texts.get(files) ?? new Map<AppLanguage, WordFile>();
    texts.set(files, ofModule);
    if (!ofModule.has(language)) ofModule.set(language, (await files[language]()).default);
  }

  const listMissing = (language: AppLanguage): readonly WordFiles[] =>
    [...texts].filter(([, ofModule]) => !ofModule.has(language)).map(([files]) => files);

  return {
    find: <Key extends string>(files: WordFiles<Key>, language: AppLanguage) => {
      const found: unknown = texts.get(files)?.get(language);
      return found as WordFile<Key> | undefined; // because `load` keeps every text under its own files
    },
    load,
    lacks: (language) => listMissing(language).length > 0,
    loadMissing: async (language) => {
      await Promise.all(listMissing(language).map((files) => load(files, language)));
    },
  };
}
