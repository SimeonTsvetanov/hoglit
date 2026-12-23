// The reader's language and the texts in it, for all screens at once.
import type {
  AppLanguage,
  Failure,
  ModuleContext,
  Result,
  WordFile,
  WordFiles,
} from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { LANGUAGE, languageOfDevice } from "./language.ts";
import { createLoadedTexts } from "./loaded-texts.ts";

/** The language in use and the texts loaded so far. A component reads them with `useWords` and `useLanguage`. */
export interface Words {
  readonly language: () => AppLanguage;
  /**
   * Loads what the new language lacks, changes every word at once, then saves the choice.
   *
   * When a text does not load, nothing changes and the answer is WORDS_NOT_LOADED. When the reader has chosen again
   * before the texts came, the older choice does nothing and is no failure.
   */
  readonly choose: (language: AppLanguage) => Promise<Result<void>>;
  /** Calls back after the language has changed, or texts have arrived. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** Loads the texts of a module, once. Rejects when they do not load; the next call tries again. */
  readonly load: (files: WordFiles) => Promise<void>;
  /** Returns the texts of a module once they are loaded. */
  readonly textsOf: <Key extends string>(files: WordFiles<Key>) => WordFile<Key> | undefined;
}

/** The words of a started app. */
interface StartedWords {
  readonly words: Words;
  /** Why the saved language could not be read. The device's language is used then. */
  readonly failure: Failure | undefined;
}

/** Begins with the saved language, else the first of the device's that the app has, else English. */
export async function startWords(context: ModuleContext): Promise<StartedWords> {
  const storage = context.bodyOf(storagePort);
  const saved = await storage.read(LANGUAGE, "app");
  const chosen = saved.ok ? saved.value?.language : undefined;
  const words = createWords({
    first: chosen ?? languageOfDevice(navigator.languages),
    save: (language) =>
      saveChoice(storage, {
        kind: LANGUAGE,
        id: "app",
        fields: () => ({ language: language() }),
      }),
  });
  return { words, failure: saved.ok ? undefined : saved.error };
}

/** What {@link createWords} needs. */
interface WordsStart {
  readonly first: AppLanguage;
  /** Gets a function and asks it when it writes, so that the last of two quick choices is the one that stays. */
  readonly save: (language: () => AppLanguage) => Promise<Result<void>>;
}

function createWords({ first, save }: WordsStart): Words {
  const texts = createLoadedTexts();
  const subscribers = new Set<{ readonly onChange: () => void }>();
  const tellAll = (): void => {
    for (const { onChange } of [...subscribers]) onChange();
  };
  let language = first;
  /** The number of the reader's last choice: only that one may still change anything. */
  let lastChoice = 0;
  // Screen readers and hyphenation follow this attribute.
  document.documentElement.lang = first;

  return {
    language: () => language,
    choose: async (next) => {
      const choice = ++lastChoice;
      // Asked again after each load: a part that opened meanwhile has its texts in the old language only. Nothing may be
      // awaited between the last answer and the change, or such a part could still slip in.
      while (texts.lacks(next)) {
        const failure = await catchFailure(texts.loadMissing(next));
        if (choice !== lastChoice) return { ok: true, value: undefined };
        if (failure !== undefined) return { ok: false, error: failure };
      }
      language = next;
      document.documentElement.lang = next;
      tellAll();
      return save(() => language);
    },
    subscribe: (onChange) => {
      // An object of its own, so that a function given twice is also ended one at a time.
      const subscriber = { onChange };
      subscribers.add(subscriber);
      return () => {
        subscribers.delete(subscriber);
      };
    },
    load: async (files) => {
      if (texts.find(files, language) !== undefined) return;
      try {
        await texts.load(files, language);
      } catch (cause: unknown) {
        // The reader can have changed the language meanwhile, and the new texts are here: then nothing is missing.
        if (texts.find(files, language) === undefined) throw cause;
      }
      // The note of a failure (shell.layers) is drawn before the words of the module that failed are here.
      tellAll();
    },
    textsOf: (files) => texts.find(files, language),
  };
}

/** Turns a file that did not load into a failure that a screen can tell. */
async function catchFailure(loading: Promise<void>): Promise<Failure | undefined> {
  try {
    await loading;
    return undefined;
  } catch (cause: unknown) {
    return { code: "WORDS_NOT_LOADED", cause };
  }
}
