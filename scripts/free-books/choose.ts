// Which books may stand in our lists, and in which form: the same rules for the texts and for the recordings.
import { type FreeBookRow, TOPICS, type Topic } from "@app/app/free-book";

/**
 * The last year in which somebody may have died for their work to be free in the European Union: it is 70 years after the end of that
 * year (Directive 2006/116/EC, Article 1). In the United States all of it is free anyway, or the libraries would not have it.
 *
 * @param now - The year in which the lists are made.
 */
export const lastFreeDeath = (now: number): number => now - 71;

/** What a library tells of a book. */
export interface ToldBook {
  readonly id: number | string;
  readonly title: string;
  readonly author: string;
  /** When each person who had a part in it died: who wrote, translated, illustrated. `undefined` for one of whom nobody knows it. */
  readonly deaths: readonly (number | undefined)[];
  /** `en`, `bg`. */
  readonly language: string;
  readonly much: number;
  /** How the library itself sorts it. */
  readonly shelves: readonly string[];
  readonly downloads: number;
}

/** Whether nobody has a right in it any more. A book without a name, and one with a person of whom too little is known, is left out. */
export const isFree = ({ deaths }: Pick<ToldBook, "deaths">, last: number): boolean =>
  deaths.length > 0 && deaths.every((year) => year !== undefined && year <= last);

/** The words with which the libraries name what we call a topic. */
const TOPIC_WORDS: Readonly<Record<Topic, RegExp>> = {
  adventure: /adventure|western|nautical|exploration/i,
  crime: /crime|detective|mystery|thriller/i,
  fantastic: /science.fiction|fantas|horror|supernatural|mythology|myths/i,
  love: /romance/i,
  children: /children/i,
  funny: /humou?r|comedy|satire/i,
  poems: /poetry|plays|drama|lyric|tragedy/i,
  true: /biograph|history|memoir|travel|essays/i,
  wisdom: /philosophy|psychology|religion|christianity|self-help/i,
};

/** Reads the topics out of the shelves of the library. */
export function bitsOf(shelves: readonly string[]): number {
  return TOPICS.reduce(
    (bits, topic, place) =>
      shelves.some((shelf) => TOPIC_WORDS[topic].test(shelf)) ? bits | (1 << place) : bits,
    0,
  );
}

/** Nobody reads it from its first page to its last, or it is one volume of many. */
const NOT_TO_READ =
  /dictionar|encyclop|thesaurus|catalogu?e|\bindex\b|\bvol(?:\.|ume)|\bno\. \d|edition\]/i;

/** The same book in another edition, or read by somebody else. */
const workOf = ({ title, author }: ToldBook): string =>
  `${title} ${author}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");

/**
 * Chooses the books of one list, those that most people take first, and of the same work the one that most people take.
 *
 * @param most - How many there may be.
 */
export function chooseRows(
  told: readonly ToldBook[],
  { last, most }: { readonly last: number; readonly most: number },
): readonly FreeBookRow[] {
  const works = new Set<string>();
  return told
    .filter((book) => isFree(book, last) && !NOT_TO_READ.test(book.title) && book.much > 0)
    .toSorted((one, other) => other.downloads - one.downloads)
    .filter((book) => {
      const work = workOf(book);
      if (works.has(work)) return false;
      works.add(work);
      return true;
    })
    .slice(0, most)
    .map(({ id, title, author, much, shelves }) => [id, title, author, much, bitsOf(shelves)]);
}
