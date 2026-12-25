// The search in a long text, such as a chapter: every place where the words stand that a reader has typed.
import { foldLetters, foldText } from "./folded-text.ts";

/** A piece of a text, as offsets in it. */
export interface TextPiece {
  readonly from: number;
  /** Behind the last letter. */
  readonly to: number;
}

/** Returns every place of the typed words, in the order of the text. */
export type TextSearch = (typed: string) => readonly TextPiece[];

/** A letter with the accents that stand behind it as characters of their own, or a letter of two units. */
const LETTERS = /\P{M}\p{M}*|\p{M}+/gsu;
/** One of them at a known offset. A pattern of its own, because `matchAll` begins where the last search of its pattern ended. */
const LETTER_HERE = new RegExp(LETTERS.source, "suy");

/** So few letters stand nearly everywhere. In Chinese, Japanese and Korean one can be a word. */
const LEAST_LETTERS = 2;
const WORD_IN_ONE_LETTER =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Tells whether there is enough in a text to search for it. */
export function canSearchFor(typed: string): boolean {
  const folded = foldText(typed);
  return folded.length >= LEAST_LETTERS || WORD_IN_ONE_LETTER.test(folded);
}

/**
 * Prepares a search in one text.
 *
 * @remarks
 * What was typed is found as it stands, also inside a longer word: "house" finds "housemaid", and "дом" finds "домът". What a
 * person leaves out when typing does not count, by the rule of `foldText`: capitals, accents, quotation marks, soft hyphens. A
 * comma or a new line is a space.
 *
 * Preparing walks through the whole text, and an answer takes hardly any time. Keep the search for as long as somebody types.
 *
 * @param text - Such as a chapter.
 * @param lines - The offsets at which a new line begins: there two words are parted, though the text has no space.
 */
export function prepareTextSearch(text: string, lines: readonly number[] = []): TextSearch {
  const { folded, starts } = foldWithPlaces(text, new Set(lines));
  return (typed) => {
    const wanted = foldText(typed);
    if (!canSearchFor(typed)) return [];
    const found: TextPiece[] = [];
    let at = folded.indexOf(wanted);
    while (at !== -1) {
      const end = at + wanted.length;
      found.push({ from: starts[at] ?? 0, to: behindLetter(text, starts[end - 1] ?? 0) });
      at = folded.indexOf(wanted, end);
    }
    return found;
  };
}

/** Returns the offset behind the letter at an offset, with its accents. */
function behindLetter(text: string, offset: number): number {
  LETTER_HERE.lastIndex = offset;
  LETTER_HERE.test(text);
  return LETTER_HERE.lastIndex;
}

/** A folded text, and for each of its units the offset of the letter out of which it came. */
interface FoldedPlaces {
  readonly folded: string;
  /** Small, because a long novel has three million of them. */
  readonly starts: Uint32Array;
}

function foldWithPlaces(text: string, lines: ReadonlySet<number>): FoldedPlaces {
  const known = new Map<string, string>(); // because a book has few different letters, and folding one is slow
  const parts: string[] = [];
  const starts: number[] = [];
  let hasGap = true;
  const add = (part: string, from: number): void => {
    for (const unit of part.split("")) {
      if (unit === " " && hasGap) continue;
      hasGap = unit === " ";
      parts.push(unit);
      starts.push(from);
    }
  };
  for (const { 0: letter, index } of text.matchAll(LETTERS)) {
    if (lines.has(index)) add(" ", index);
    let part = known.get(letter);
    if (part === undefined) {
      part = foldLetters(letter);
      known.set(letter, part);
    }
    add(part, index);
  }
  return { folded: parts.join(""), starts: Uint32Array.from(starts) };
}
