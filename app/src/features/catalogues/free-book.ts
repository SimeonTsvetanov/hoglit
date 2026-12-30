// What a list of free books says of each: the form of the files in lists/, which `pnpm lists:write` makes.

/** The languages for which there is a list. */
export const LIST_LANGUAGES = ["bg", "en"] as const;

/** Names one of them. */
export type ListLanguage = (typeof LIST_LANGUAGES)[number];

/** What a reader can look for. Its place in this list is its bit in `FreeBookRow`, so a new one goes to the end. */
export const TOPICS = [
  "adventure",
  "crime",
  "fantastic",
  "love",
  "children",
  "funny",
  "poems",
  "true",
  "wisdom",
] as const;

/** Names a topic. */
export type Topic = (typeof TOPICS)[number];

/**
 * One book as it lies in a list: its number or name in its library, the title, the author, how much there is of it, and its
 * topics, one bit each. A book to read says its size in kilobytes, a recording its length in minutes.
 */
export type FreeBookRow = readonly [
  id: number | string,
  title: string,
  author: string,
  much: number,
  topics: number,
];

/** What the lists are for. */
export type Medium = "text" | "audio";

/** One book, as the screens show it. */
export interface FreeBook {
  /** Its number at Project Gutenberg, or the name of its page at archive.org. */
  readonly id: string;
  readonly medium: Medium;
  readonly title: string;
  readonly author: string;
  /** The language of the book. */
  readonly language: ListLanguage;
  /** Kilobytes of a book to read, minutes of a recording. */
  readonly much: number;
  readonly topics: readonly Topic[];
}

/** Makes the books of one list out of its rows. */
export function readRows(
  rows: readonly FreeBookRow[],
  { medium, language }: Pick<FreeBook, "medium" | "language">,
): readonly FreeBook[] {
  return rows.map(([id, title, author, much, bits]) => ({
    id: String(id),
    medium,
    language,
    title,
    author,
    much,
    topics: TOPICS.filter((_, place) => (bits & (1 << place)) !== 0),
  }));
}
