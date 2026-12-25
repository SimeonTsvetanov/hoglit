// The form in which texts are compared, for the order of the shelf and for every search. Nobody ever sees it.

/** The accents of Latin, Greek and Cyrillic letters, once `normalize` has parted them from their letters. */
const ACCENTS = /[\u0300-\u036f]/g;

/** Quotation marks and apostrophes, straight and curly, and characters without a picture, such as a soft hyphen. */
const NOT_TYPED = /["'`„‚′\p{Pi}\p{Pf}\p{Default_Ignorable_Code_Point}]/gu;

/** Letters that Unicode does not take apart, as people type them on a keyboard without them. */
const PLAIN_LETTERS: ReadonlyMap<string, string> = new Map([
  ["ø", "o"],
  ["ł", "l"],
  ["đ", "d"],
  ["æ", "ae"],
  ["œ", "oe"],
]);
const NOT_PLAIN = new RegExp(`[${[...PLAIN_LETTERS.keys()].join("")}]`, "g");

const PUNCTUATION_AND_GAPS = /[\p{P}\p{Z}\p{Cc}]+/gu;

/**
 * Returns a text without what a person leaves out when typing it: capitals, accents, quotation marks and other
 * punctuation. Its words stand apart by one space.
 *
 * @remarks
 * - An accent on a letter does not count: "ѝ" is "и", "ё" is "е", "é" is "e". Only "й" stays, because in Bulgarian it is a
 *   letter of its own, after "и" in the alphabet.
 * - A letter with a stroke and two letters in one are written plainly: "Nesbø" is "nesbo", "Œuvres" is "oeuvres".
 * - A quotation mark or an apostrophe vanishes, so "O’Brien" is found by "obrien" too. Any other mark parts two words, so
 *   "спомен–роман" is found by "спомен роман".
 */
export function foldText(text: string): string {
  return foldLetters(text).trim();
}

/** Does what {@link foldText} does, and leaves the space at either end where there was one: so a piece of a text can be folded. */
export function foldLetters(text: string): string {
  return (
    text
      .normalize("NFKD")
      // To capitals and back, because only they make "ß" and "SS" the same; and small first, for the capital "ẞ".
      .toLowerCase()
      .toUpperCase()
      .toLowerCase()
      .replaceAll("и\u0306", "й")
      .replace(ACCENTS, "")
      .replace(NOT_PLAIN, (letter) => PLAIN_LETTERS.get(letter) ?? letter)
      // Greek writes its "σ" as "ς" at the end of a word, and a part of a word ends somewhere else.
      .replaceAll("ς", "σ")
      .replace(NOT_TYPED, "")
      .replace(PUNCTUATION_AND_GAPS, " ")
  );
}
