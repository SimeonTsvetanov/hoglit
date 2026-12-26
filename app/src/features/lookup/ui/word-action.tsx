// "Dictionary", beside what else can be done with the words that are selected on the page.
import type { ReactNode } from "react";
import { useBookId } from "../../../shell/layers/index.ts";
import { Action } from "../../../shell/look/index.ts";
import { useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { openWord, wordIn } from "../chosen-word.ts";
import { DICTIONARY_DRAWING } from "../drawings.ts";
import { lookupWords } from "../words.ts";

/** The part for the slot `reader.word`. A whole sentence has none: no dictionary knows one. */
export function WordAction(): ReactNode {
  const say = useWords(lookupWords);
  const book = useOpenBook(useBookId());
  const touched = book?.touched;
  if (book === undefined || touched === undefined || !("text" in touched)) return null;
  const { words, from } = touched.text;
  const word = wordIn(words);
  if (word === undefined) return null;
  return (
    <Action
      icon={DICTIONARY_DRAWING}
      text={say("look")}
      onClick={() => {
        openWord(word, from, book);
        book.putDown();
      }}
    />
  );
}
