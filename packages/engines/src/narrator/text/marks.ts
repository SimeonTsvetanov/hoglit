// The marks for the stress that stand in a text between the letters.
import { ACUTE, GRAVE, isVowel, NO_STRESS } from "./rules.ts";

/** A word without its marks, and what they said. */
export interface MarkedWord {
  /** As it is written, large letters too. */
  readonly plain: string;
  /** The numbers of the stressed vowels, from 0. Missing when nothing is marked. */
  readonly stresses: readonly number[] | undefined;
}

const MARKS = /[\u0300\u0301\u0331+]/gu;

/** Reads the marks: "+" before a vowel, or an accent behind it. When one stands elsewhere, none of the word counts. */
export function readMarks(word: string): MarkedWord {
  const plain = word.replace(MARKS, "");
  const marked = new Set<number>();
  let vowel = -1;
  let before = "";
  for (const letter of word) {
    const isHere = isVowel(letter.toLowerCase());
    if (isHere) vowel += 1;
    const isAccent = letter === ACUTE || letter === GRAVE;
    if (isAccent && !isVowel(before.toLowerCase())) return { plain, stresses: undefined };
    if (before === "+" && !isHere) return { plain, stresses: undefined };
    if (isAccent || before === "+") marked.add(vowel);
    before = letter;
  }
  if (marked.size > 0) return { plain, stresses: [...marked].toSorted((a, b) => a - b) };
  return { plain, stresses: word.includes(NO_STRESS) ? [] : undefined };
}
