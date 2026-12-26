// Which word the sheet shows. The address of a screen names none, so it is remembered here until the app closes.
import type { Locator } from "@app/core/contracts";
import { openScreen } from "../../shell/layers/index.ts";
import type { OpenBook } from "../../shell/reading/index.ts";

/** A word on the page of a book. */
export interface ChosenWord {
  readonly word: string;
  readonly bookId: string;
  readonly editionId: string;
  readonly place: Locator;
  /** The book in which it stands, for the text around it. */
  readonly book: OpenBook;
}

/** More of them are a sentence, which no dictionary has. */
const MOST_WORDS = 4;

let chosen: ChosenWord | undefined;

/** Returns what of a selected text can be looked up: without the signs around it. Nothing when it is no word, or too many. */
export function wordIn(text: string): string | undefined {
  const word = text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const count = word.split(/\p{White_Space}+/u).length;
  return word === "" || count > MOST_WORDS ? undefined : word;
}

/** Opens the sheet of a word that is selected on the page. */
export function openWord(word: string, place: Locator, book: OpenBook): void {
  chosen = { word, bookId: book.bookId, editionId: book.editionId, place, book };
  openScreen("sheet.word", { bookId: book.bookId });
}

/** Returns the word that was opened last. `undefined` after a new start, for a sheet that the history brings back. */
export const chosenWord = (): ChosenWord | undefined => chosen;
