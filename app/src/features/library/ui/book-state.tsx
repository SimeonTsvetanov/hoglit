// How far a book is read, in one word or number.
import type { ReactNode } from "react";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Reading } from "../arrange-shelf.ts";
import { libraryWords } from "../words.ts";

const WORD_OF = {
  new: "book.new",
  started: "book.started",
  finished: "book.finished",
} as const satisfies Readonly<Record<Reading["state"], string>>;

/** Says "New", "24%" or "Finished", and "Started" while nobody has counted how long the book is. */
export function BookState({ reading }: { readonly reading: Reading }): ReactNode {
  const say = useWords(libraryWords);
  const [language] = useLanguage();
  if (reading.state === "started" && reading.percent !== undefined) {
    return new Intl.NumberFormat(language, { style: "percent" }).format(reading.percent / 100);
  }
  return say(WORD_OF[reading.state]);
}
