// What the dictionaries say of the word on the sheet, and the way of that word into the list.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { sentenceAround } from "@app/core/lookup";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ChosenWord } from "./chosen-word.ts";
import { dictionariesOf, type DictionariesView } from "./dictionaries.ts";
import { firstMeaning } from "./first-meaning.ts";
import type { Answer } from "./look-up.ts";
import { savedWordsOf, type WordsView } from "./saved-words.ts";

/** What the sheet shows. */
export type Lookup =
  | { readonly state: "looking" }
  | { readonly state: "noDictionary" }
  | {
      readonly state: "answered";
      /** Empty when no dictionary has the word. */
      readonly answers: readonly Answer[];
      /** Its id in the list. Missing when no dictionary has it, or when it could not be kept. */
      readonly savedId: string | undefined;
      readonly failure: Failure | undefined;
    };

/** The dictionaries, for a component. */
export function useDictionaries(context: ModuleContext): DictionariesView {
  const { subscribe, current, reload } = dictionariesOf(context);
  useEffect(() => {
    void reload();
  }, [reload]);
  return useSyncExternalStore(subscribe, current);
}

/** The saved words, for a component. */
export function useSavedWords(context: ModuleContext): WordsView {
  const { subscribe, current, reload } = savedWordsOf(context);
  useEffect(() => {
    void reload();
  }, [reload]);
  return useSyncExternalStore(subscribe, current);
}

/** Looks a word up, and once more when a dictionary was added. A word that is found is saved by itself. */
export function useLookup(context: ModuleContext, chosen: ChosenWord | undefined): Lookup {
  const { state, dictionaries, failure } = useDictionaries(context);
  const ids = dictionaries.map(({ id }) => id).join(" ");
  const [lookup, setLookup] = useState<Lookup>({ state: "looking" });
  useEffect(() => {
    if (chosen === undefined || state !== "read" || ids === "") return undefined;
    let isOver = false;
    void look(context, chosen).then((found) => {
      if (!isOver) setLookup(found);
    });
    return () => {
      isOver = true;
    };
  }, [context, chosen, state, ids]);
  if (state === "reading") return { state: "looking" };
  if (ids !== "") return lookup;
  if (failure === undefined) return { state: "noDictionary" };
  return { state: "answered", answers: [], savedId: undefined, failure };
}

async function look(context: ModuleContext, chosen: ChosenWord): Promise<Lookup> {
  const { word, bookId, editionId, place, book } = chosen;
  const chapter = await book.readText(place.chapter);
  const language =
    chapter.ok && chapter.value.language !== "" ? chapter.value.language : guess(word);
  const found = await dictionariesOf(context).lookUp(word, language);
  if (!found.ok) {
    return { state: "answered", answers: [], savedId: undefined, failure: found.error };
  }
  const meanings = found.value.flatMap((answer) => answer.meanings);
  const [first] = meanings;
  if (first === undefined) {
    return { state: "answered", answers: [], savedId: undefined, failure: undefined };
  }
  const saved = await savedWordsOf(context).remember({
    word,
    headword: first.headword === word ? undefined : first.headword,
    meaning: firstMeaning(meanings),
    sentence: chapter.ok ? sentenceAround(chapter.value, place.charactersBefore) : "",
    bookId,
    editionId,
    place,
  });
  return {
    state: "answered",
    answers: found.value,
    savedId: saved.ok ? saved.value : undefined,
    failure: saved.ok ? undefined : saved.error,
  };
}

/** The language of a book that does not name one, by the letters of the word. */
const guess = (word: string): string => (/\p{Script=Cyrillic}/u.test(word) ? "bg" : "en");
