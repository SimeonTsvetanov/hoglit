// How far a book is read, in one word or number.
import type { ReactNode } from "react";
import { useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { ShelfBook } from "../arrange-shelf.ts";
import { libraryWords } from "../words.ts";

const WORD_OF = {
  new: "book.new",
  started: "book.started",
  finished: "book.finished",
} as const satisfies Readonly<Record<ShelfBook["reading"]["state"], string>>;

/** Says "New", "24%" or "Finished", and "Started" while nobody has counted how long the book is. */
export function BookState({ reading, medium }: Pick<ShelfBook, "reading" | "medium">): ReactNode {
  const say = useWords(libraryWords);
  const sayPercent = useSayPercent();
  if (reading.state === "started" && reading.percent !== undefined) {
    return sayPercent(reading.percent);
  }
  if (reading.state === "finished" && medium === "audio") return say("book.heard");
  return say(WORD_OF[reading.state]);
}
