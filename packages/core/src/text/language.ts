// Tells a Bulgarian text by its letters. Many files name no language or a wrong one, "en" above all, and by the language a
// browser divides words and chooses the forms of Cyrillic letters.

/** What the letters of a text say. */
interface LetterCount {
  readonly latin: number;
  readonly cyrillic: number;
  /** Cyrillic letters that Bulgarian does not write: "ы", "э", "ё", "ј", "ї" and many more. */
  readonly foreign: number;
  /** "ъ": a vowel in Bulgarian, about every sixtieth letter. Russian writes it once in thousands, Serbian never. */
  readonly erGolyam: number;
}

/** Fewer letters than these say nothing for sure: "Глава 2" is Bulgarian and Russian. */
const ENOUGH_LETTERS = 200;
/** The least share of "ъ" in a Bulgarian text. A long one has 1.5 to 2 in a hundred. */
const LEAST_ER_GOLYAM = 0.005;
/** The most of foreign letters: a Bulgarian novel may quote a Russian letter. Russian has more than 2 in a hundred. */
const MOST_FOREIGN = 0.01;

const LATIN = /[A-Za-z\u00c0-\u024f]/g;
const CYRILLIC = /[\u0400-\u052f]/g;
/** The alphabet of today with "ѝ", and "ѣ", "ѫ", "ѭ" of the books before 1945. */
const NOT_BULGARIAN = /(?![А-Яа-яЍѝѢѣѪѫѬѭ])[\u0400-\u052f]|[ЫыЭэ]/g;
const ER_GOLYAM = /[Ъъ]/g;

function countLetters(text: string): LetterCount {
  const count = (letters: RegExp): number => text.match(letters)?.length ?? 0;
  return {
    latin: count(LATIN),
    cyrillic: count(CYRILLIC),
    foreign: count(NOT_BULGARIAN),
    erGolyam: count(ER_GOLYAM),
  };
}

/** Tells whether a language tag names Bulgarian: "bg", "bg-BG". */
export const isBulgarianTag = (tag: string): boolean => /^bg(?:$|[-_])/i.test(tag);

/**
 * Tells by its letters whether a text is Bulgarian. A text is when most of its letters are Cyrillic, at least one in 200 of
 * these is "ъ", and at most one in 100 is a letter that Bulgarian does not write.
 *
 * @returns `undefined` when there are too few letters to tell.
 */
export function isBulgarianText(text: string): boolean | undefined {
  const { latin, cyrillic, foreign, erGolyam } = countLetters(text);
  if (cyrillic + latin < ENOUGH_LETTERS) return undefined;
  return (
    cyrillic > latin && erGolyam >= cyrillic * LEAST_ER_GOLYAM && foreign <= cyrillic * MOST_FOREIGN
  );
}

/**
 * Tells whether a text cannot be in the language that a file names for it: most of its letters are Cyrillic, and that
 * language is written with others. Programs write "en-US" on every paragraph of a Bulgarian book.
 */
export function isWrongTag(text: string, tag: string): boolean {
  const { latin, cyrillic } = countLetters(text);
  return cyrillic > latin && !isWrittenInCyrillic(tag);
}

function isWrittenInCyrillic(tag: string): boolean {
  try {
    return new Intl.Locale(tag).maximize().script === "Cyrl";
  } catch {
    return false; // because a tag that breaks the rules, such as "bulgarian text", names no language
  }
}
