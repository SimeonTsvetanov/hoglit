// The form of a rule that writes a text as it is said, and what all of them share. The rules follow those of bgmtts3-fast by Mony
// Dochev (MIT), so that the voice gets what it was trained with: licence.txt.

/** One place where a rule fits. */
export interface Found {
  readonly whole: string;
  /** What stands in the brackets of the pattern, from the first on. What did not take part is empty. */
  readonly parts: readonly string[];
  readonly before: string;
  readonly after: string;
}

/** A pattern, and what is said instead. */
export interface Rule {
  readonly find: RegExp;
  readonly say: (found: Found) => string;
}

/** What belongs to a word, for use between square brackets: letters, digits and the line below. */
export const IN_WORD = String.raw`\p{L}\p{N}_`;

const WITH_MARKS = String.raw`[${IN_WORD}\u0300-\u036f]`;

/** The beginning or the end of a word. That of the language knows only Latin letters. */
export const EDGE = `(?:(?<=${WITH_MARKS})(?!${WITH_MARKS})|(?<!${WITH_MARKS})(?=${WITH_MARKS}))`;

/** Makes the pattern of a rule. It is looked for everywhere in a text. */
export const pattern = (source: string, flags = ""): RegExp => new RegExp(source, `gu${flags}`);

/** Says everything to which a rule fits as the rule wants it. */
export function follow(text: string, { find, say }: Rule): string {
  return text.replace(find, (whole: string, ...rest: unknown[]) => {
    const at = rest.findIndex((part) => typeof part === "number");
    const parts = rest.slice(0, at).map((part) => (typeof part === "string" ? part : ""));
    const from = Number(rest[at]);
    const before = text.slice(0, from);
    return say({ whole, parts, before, after: text.slice(from + whole.length) });
  });
}

/** Follows one rule after the other. */
export const followAll = (text: string, rules: readonly Rule[]): string =>
  rules.reduce(follow, text);

/** The full stop of a short form is also that of the sentence when a capital letter follows. */
export const stopBefore = (after: string): string => (/^\s+[А-ЯA-Z]/u.test(after) ? "." : "");

const VOWELS = "аеиоуъюяѝѐ";

/** Whether a small letter is a vowel. */
export const isVowel = (letter: string): boolean => letter !== "" && VOWELS.includes(letter);

/** Counts the vowels, which are the syllables. */
export const countVowels = (word: string): number =>
  Array.from(word.toLowerCase()).filter(isVowel).length;

/** The mark behind a vowel that is stressed. */
export const GRAVE = "\u0300";
/** The other mark for the same. */
export const ACUTE = "\u0301";
/** Behind a word: it has no stress at all. */
export const NO_STRESS = "\u0331";

/** Marks the last vowel, as in the name of a letter behind which nothing comes. */
export function stressLastVowel(word: string): string {
  const at = Array.from(word).findLastIndex((letter) => "аеиоуъюя".includes(letter));
  return at === -1 ? word : `${word.slice(0, at + 1)}${GRAVE}${word.slice(at + 1)}`;
}
