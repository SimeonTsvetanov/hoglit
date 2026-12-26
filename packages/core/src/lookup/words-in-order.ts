// The list My words, and the file that it goes out in.
import type { KeptWord } from "./records.ts";

/** Puts the word that was looked up last first. */
export function wordsInOrder(words: readonly KeptWord[]): readonly KeptWord[] {
  return words.toSorted((one, other) => other.savedAt - one.savedAt);
}

/** Every program that reads tables takes a file that begins with it for UTF-8, and Excel takes no other for that. */
const BYTE_ORDER_MARK = "\ufeff";

/**
 * Writes all words as a table (CSV), which a program for tables and one for flashcards can read: one word on each line.
 *
 * @param headings - Of the four columns, in the language of the reader.
 * @param titleOf - The title of a book, empty when nobody knows it any more.
 */
export function writeWords(
  words: readonly KeptWord[],
  headings: readonly [word: string, meaning: string, sentence: string, book: string],
  titleOf: (bookId: string) => string,
): string {
  const rows = wordsInOrder(words).map(({ word, headword, meaning = "", sentence, bookId }) => [
    headword ?? word,
    meaning,
    sentence,
    titleOf(bookId),
  ]);
  return BYTE_ORDER_MARK + [headings, ...rows].map(writeRow).join("");
}

function writeRow(cells: readonly string[]): string {
  return `${cells.map(writeCell).join(",")}\r\n`;
}

/** A program for tables would take a cell that begins with one of these signs for a formula. A book can hold any text. */
const FORMULA = /^[=+\-@\t\r]/;

function writeCell(text: string): string {
  const harmless = FORMULA.test(text) ? `'${text}` : text;
  return `"${harmless.replaceAll('"', '""')}"`;
}
