// How a component reads its texts and the language.
import type { AppLanguage, WordFiles } from "@app/core/contracts";
import { type Context, createContext, use, useSyncExternalStore } from "react";
import { type CountedKey, formAfter, writeCount, writePercent } from "./counted-text.ts";
import type { Words } from "./words-store.ts";

/** Holds the words of the started app. `showApp` fills it. */
export const WordsContext: Context<Words | undefined> = createContext<Words | undefined>(undefined);

/**
 * Returns the words of the app, for the shell. A feature reads its texts with {@link useWords}.
 *
 * @throws An error outside of a started app: a bug, and the message names the repair.
 */
export function useAppWords(): Words {
  const words = use(WordsContext);
  if (words === undefined) {
    throw new Error("No words above this component: draw it inside <WordsContext value={words}>.");
  }
  return words;
}

/** Returns the text of a key, in the reader's language. The type of `say`. */
export type Say<Key extends string> = (key: Key) => string;

/**
 * Reads the texts of one module, and draws the component again when the language changes.
 *
 * A key that is not in the word files does not compile. Write it out in quotes, never put together from pieces: the
 * check of the words finds an unused or a missing text only that way. For a list, use a table from the thing to its key.
 *
 * @throws An error when the texts are not loaded. The shell loads the files that a manifest names together with the code
 * of the module, so a component never waits for a text.
 *
 * @example
 * const say = useWords(libraryWords);
 * return <p>{say("shelf.empty")}</p>;
 */
export function useWords<Key extends string>(files: WordFiles<Key>): Say<Key> {
  const { subscribe, textsOf } = useAppWords();
  const texts = useSyncExternalStore(subscribe, () => textsOf(files));
  if (texts === undefined) {
    throw new Error(
      'Texts used before they were loaded: name these files under "words" in the manifest of the module.',
    );
  }
  return (key) => texts[key];
}

/**
 * Reads the texts of one module that count something, each in the form that its number asks for. The word files hold a text
 * for each form, `minutes.one` and `minutes.other`, and `{count}` where the number belongs.
 *
 * @example
 * const sayCount = useSayCount(readerWords);
 * return <p>{sayCount("minutes", 21)}</p>; // "21 minutes", "21 минути"
 */
export function useSayCount<Key extends string>(
  files: WordFiles<Key>,
): (key: CountedKey<Key>, count: number) => string {
  const say = useWords(files);
  const [language] = useLanguage();
  // because `CountedKey` lets only a name pass whose every form is a key
  return (key, count) =>
    writeCount(language, say(`${key}.${formAfter(language, count)}` as Key), count);
}

/** Returns the function that writes per cent in the reader's language: 34 becomes "34%". */
export function useSayPercent(): (percent: number) => string {
  const [language] = useLanguage();
  return (percent) => writePercent(language, percent);
}

/**
 * Returns the language in use and the function that changes it, like `useState`.
 *
 * @example
 * const [language, choose] = useLanguage();
 * const result = await choose("bg"); // a `Result`: tell the reader when it is a failure
 */
export function useLanguage(): readonly [AppLanguage, Words["choose"]] {
  const { subscribe, language, choose } = useAppWords();
  return [useSyncExternalStore(subscribe, language), choose];
}
