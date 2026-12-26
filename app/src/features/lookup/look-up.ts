// Asks the files of the dictionaries for a word.
import type { Failure, ModuleContext, Result, Stored } from "@app/core/contracts";
import { type Dictionary, formsToTry } from "@app/core/lookup";
import type { Meaning, OpenDictionary } from "@app/engines/dictionary";
import { storedFilesPort } from "@app/platform/storage";
import { loadEngine } from "./load-engine.ts";

/** What one dictionary says of a word. */
export interface Answer {
  readonly dictionary: Stored<Dictionary>;
  readonly meanings: readonly Meaning[];
}

/** Keeps the dictionaries open that were asked: the list of the words of one has some megabytes, so it is read once. */
export interface Lookups {
  /** Asks each of the dictionaries, in their order. One that has not the word is not among the answers. */
  readonly lookUp: (
    dictionaries: readonly Stored<Dictionary>[],
    word: string,
    language: string,
  ) => Promise<Result<readonly Answer[]>>;
  /** Lets go of one that is about to be removed. */
  readonly close: (id: string) => void;
}

/** Creates them. No file is open before the first word. */
export function createLookups(context: ModuleContext): Lookups {
  const open = new Map<string, Promise<Result<OpenDictionary>>>();
  const ask = async (
    dictionary: Stored<Dictionary>,
    forms: readonly string[],
  ): Promise<Result<readonly Meaning[]>> => {
    const opening = open.get(dictionary.id) ?? openKept(context, dictionary);
    open.set(dictionary.id, opening);
    const opened = await opening;
    const found = opened.ok ? await opened.value.find(forms) : opened;
    if (!found.ok) open.delete(dictionary.id); // the next word tries again
    return found;
  };
  return {
    lookUp: async (dictionaries, word, language) => {
      const forms = formsToTry(word, language);
      const answers: Answer[] = [];
      let failure: Failure | undefined;
      for (const dictionary of dictionaries) {
        const found = await ask(dictionary, forms);
        if (!found.ok) failure = found.error;
        else if (found.value.length > 0) answers.push({ dictionary, meanings: found.value });
      }
      // Another dictionary has it: then nobody needs to hear of the one that is broken.
      if (answers.length === 0 && failure !== undefined) return { ok: false, error: failure };
      return { ok: true, value: answers };
    },
    close: (id) => void open.delete(id),
  };
}

async function openKept(
  { bodyOf }: ModuleContext,
  dictionary: Stored<Dictionary>,
): Promise<Result<OpenDictionary>> {
  const engine = await loadEngine();
  if (!engine.ok) return engine;
  const file = await bodyOf(storedFilesPort).open(dictionary.id);
  if (!file.ok) return file;
  if (file.value === undefined) {
    return { ok: false, error: { code: "DICTIONARY_DAMAGED", cause: "Its file has gone." } };
  }
  return engine.value.openDictionary(file.value, dictionary);
}
