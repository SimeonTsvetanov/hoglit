// What the shelf shows of a book, from what its file says about itself.
import type { Publication } from "../contracts/index.ts";
import type { Book, Series } from "./records.ts";
import { cleanText } from "./shown-text.ts";

/** The part of an opened book that describes it. */
export type SelfDescription = Pick<
  Publication,
  "format" | "title" | "authors" | "series" | "language"
>;

/** The fields of a {@link Book} that come from its file. */
export type BookDescription = Pick<Book, "title" | "authors" | "series" | "language">;

/** A title for a file without title and without a name that can be seen. No word, because core speaks no language. */
const NO_TITLE = "?";

/** More than any real anthology names. A hostile file could fill the record of the book with names. */
const MOST_AUTHORS = 100;

/** The tags that say "I do not know", "several" or "none" instead of naming a language. */
const NO_LANGUAGE = /^(?:und|mis|mul|zxx)\b/;

/** Returns the name of a file without the ending of its format: "alice.epub" → "alice". Another ending may be a word. */
function titleOfFile(fileName: string, format: string): string | undefined {
  const name = cleanText(fileName);
  const ending = `.${format}`.toLowerCase();
  if (name?.toLowerCase().endsWith(ending) !== true) return name;
  return cleanText(name.slice(0, -ending.length)) ?? name;
}

function describeSeries(said: SelfDescription["series"]): Series | undefined {
  const name = cleanText(said?.name ?? "");
  if (name === undefined) return undefined;
  const number = said?.number;
  return Number.isFinite(number) ? { name, number } : { name };
}

/**
 * Writes a language tag in its one usual form: "bg_BG", "BG-bg" and "bul-BG" are all "bg-BG". The region stays,
 * because hyphens can depend on it, so numbers by language have to compare only what stands before the first "-".
 */
function describeLanguage(said = ""): string | undefined {
  const tag = said.trim().replaceAll("_", "-");
  // A word such as "english" has the form of a tag too, but every language of a book has two or three letters.
  if (!/^[a-z]{2,3}(?:-[a-z\d]{1,8}){0,5}$/i.test(tag)) return undefined;
  try {
    const [usual] = Intl.getCanonicalLocales(tag);
    return usual === undefined || NO_LANGUAGE.test(usual) ? undefined : usual;
  } catch {
    return undefined; // because it throws for a tag that is wrong inside, and such a tag names no language
  }
}

/**
 * Makes what a file says about itself fit to be stored and shown.
 *
 * @remarks
 * The title can always be shown. When the file has none, it is the name of the file; when that cannot be seen either, "?".
 *
 * Authors keep the form and the order of the file. "Tolstoy, Leo" is not turned round: in real files "Peter Smith, John
 * Doe" are two people, and "Martin Luther King, Jr." is one, so no rule about the comma is right.
 *
 * @param said - The opened book, or only the fields that describe it.
 * @param fileName - The name of the file as the reader knows it, such as "alice.epub".
 */
export function describeBook(said: SelfDescription, fileName: string): BookDescription {
  const authors = said.authors.slice(0, MOST_AUTHORS).flatMap((name) => cleanText(name) ?? []);
  return {
    title: cleanText(said.title) ?? titleOfFile(fileName, said.format) ?? NO_TITLE,
    authors: [...new Set(authors)],
    series: describeSeries(said.series),
    language: describeLanguage(said.language),
  };
}
