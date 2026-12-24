// Which characters of a text count, and what a word is. Only the first is the counting rule: every stored place was made
// with it, so a change of what counts gives COUNTING_RULE a new number (docs/adr/001-what-a-reader-keeps.md). A change of
// what a word is does not: it makes stored numbers of words old, and no place moves.

/**
 * The version of the rule that says which characters count, for `countingRule` in a stored record.
 *
 * @remarks
 * Rule 1: every UTF-16 unit of the text counts, but soft hyphens do not. The app puts those in where a browser
 * cannot divide the words of a language, so they come and go with the browser, and a place must not move with them.
 *
 * Everything else counts, seen or not: each space, a no-break space, a character without width, an accent that stands as
 * a character of its own. Nothing else is taken out, joined or tidied, so a count is a difference of two offsets in
 * {@link countedText}, {@link offsetAfter} leads back to the text on the page, and every browser gives the same. A new rule
 * makes every stored count a rough hint, so it needs a strong reason.
 */
export const COUNTING_RULE = 1;

const SOFT_HYPHEN = "\u00ad";

/** What makes a word, and where it begins: a dash alone is none. */
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/gu;
/**
 * What ends a word. Old files write a dash as "--" and an ellipsis as "...". A gap is not \s, which also takes U+FEFF, without
 * width.
 */
const GAP = /[\p{White_Space}–—―…]|--|\.\./gu;

/** Returns the text without the characters that do not count: the text into which a stored number of characters points. */
export function countedText(text: string): string {
  return text.replaceAll(SOFT_HYPHEN, "");
}

/** Returns how many characters of a text count, by the rule {@link COUNTING_RULE}. */
export function countCharacters(text: string): number {
  return countedText(text).length;
}

/**
 * Finds a counted character in a text that may hold soft hyphens: the way back from a stored number to the page.
 *
 * @param text - The text as it stands on the page.
 * @param place - `count`: how many counted characters stand before the one that is wanted. `from`: the offset at which the
 * counting begins, 0 unless given.
 * @returns The offset of the character itself, never that of a soft hyphen in front of it. The end of the text when it has
 * no more than `count` characters.
 */
export function offsetAfter(
  text: string,
  { count, from = 0 }: { readonly count: number; readonly from?: number },
): number {
  let offset = from;
  let left = count;
  while (offset < text.length && (left > 0 || text[offset] === SOFT_HYPHEN)) {
    if (text[offset] !== SOFT_HYPHEN) left -= 1;
    offset += 1;
  }
  return offset;
}

/**
 * Returns how many words a text has, for the time it takes to read.
 *
 * @remarks
 * A word ends at a space, a dash or an ellipsis, and holds at least one letter or digit: "по-добре", "don’t" and "1.87"
 * are one word each, "sterling—something" is two, a dash alone is none. A space that does not break the line parts two
 * words as well. A character without width does not, because the reader sees one word.
 *
 * Chinese, Japanese and Thai write no space between words: there a stretch between two gaps is counted as one. A
 * better rule for words makes the numbers in stored outlines old, but it is no new {@link COUNTING_RULE}: no place moves.
 *
 * @param text - One heading or paragraph, or several with a space or a line break between them. Where two of them touch,
 * the last word of the first and the first word of the second are counted as one.
 */
export function countWords(text: string): number {
  const counted = countedText(text);
  let words = 0;
  // Two searches in turn, and no pattern for a whole word: that one runs out of memory in a word of ten million letters.
  let letter = findBehind(LETTER_OR_DIGIT, counted, 0);
  while (letter !== undefined) {
    words += 1;
    const gap = findBehind(GAP, counted, letter);
    letter = gap === undefined ? undefined : findBehind(LETTER_OR_DIGIT, counted, gap);
  }
  return words;
}

/** Returns the place behind the next match of a pattern, or `undefined` when there is none. */
function findBehind(pattern: RegExp, text: string, from: number): number | undefined {
  pattern.lastIndex = from;
  return pattern.test(text) ? pattern.lastIndex : undefined;
}
