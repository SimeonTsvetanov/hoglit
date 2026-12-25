// An open book for the tests of whoever reads `shell.reading`.
import type { Locator } from "@app/core/contracts";
import type { OpenBook } from "../open-book.ts";

const FIRST_PLACE: Locator = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

/** Makes the open book "walden", at its beginning. Its ways do nothing, unless the test gives others. */
export function madeUpBook(changes: Partial<OpenBook> = {}): OpenBook {
  return {
    bookId: "walden",
    editionId: "walden",
    outline: undefined,
    shown: { place: FIRST_PLACE, isEnd: false },
    seenMarks: [],
    touched: undefined,
    isReadAloud: false,
    wordsPerMinute: 200,
    goTo: () => undefined,
    follow: () => Promise.resolve(),
    readAloud: () => undefined,
    mark: () => undefined,
    putDown: () => undefined,
    readText: () => new Promise(() => undefined),
    ...changes,
  };
}
