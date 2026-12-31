// Cuts a written-out text into words, spaces and signs.
import { readMarks } from "./marks.ts";
import { sayNumber } from "./numbers.ts";
import { countVowels, GRAVE } from "./rules.ts";

/** A Bulgarian word. */
export interface WordItem {
  readonly kind: "word";
  /** As it stands in the text, without marks. */
  readonly plain: string;
  /** The same in small letters. */
  readonly word: string;
  readonly vowelCount: number;
  /** The stresses that came with the text. */
  readonly marked: readonly number[] | undefined;
  /** Whether a mark stood in it, also that of "ѝ". */
  readonly isMarked: boolean;
  /** The numbers of the stressed vowels. Missing as long as nobody knows them; empty when the word has none. */
  stresses: readonly number[] | undefined;
}

/** Words of the Latin alphabet, with one space between them. */
export interface LatinItem {
  readonly kind: "latin";
  readonly text: string;
}

/** A sign that the voices know, or a space. */
export interface SignItem {
  readonly kind: "sign";
  readonly text: string;
}

/** One piece of a text. */
export type Item = WordItem | LatinItem | SignItem;

const KNOWN_SIGNS = ".,!?;:-—…\"'()";
const LIKE_KNOWN: Readonly<Partial<Record<string, string>>> = {
  "„": '"',
  "“": '"',
  "”": '"',
  "«": '"',
  "»": '"',
  "‘": "'",
  "’": "'",
  "–": "—",
  "‐": "-",
  "‑": "-",
};

const LATIN = String.raw`[A-Za-zÀ-ɏ][\u0300-\u036fA-Za-zÀ-ɏ]*(?:['’][A-Za-z]+)*`;
const PIECES = new RegExp(
  String.raw`(?<word>[+Ѐ-ӿ][\u0300\u0301\u0331+Ѐ-ӿ]*)|(?<latin>${LATIN}(?:\s+${LATIN})*)|(?<digits>\d+)|(?<other>\s+|.)`,
  "gsu",
);

/** The largest number that is said as one. */
const LARGEST = 9999;

function readDigits(digits: string): readonly Item[] {
  const number = Number(digits);
  const said =
    number <= LARGEST
      ? sayNumber(number)
      : Array.from(digits)
          .map((digit) => sayNumber(Number(digit)))
          .join(" ");
  return cutItems(said);
}

function readWord(written: string): WordItem {
  const { plain, stresses } = readMarks(written);
  const word = plain.toLowerCase();
  // This mark over "и" makes the pronoun of it, which has no stress. A letter that is spelled has the other one.
  const marked = word === "и" && written.includes(GRAVE) ? [] : stresses;
  const isMarked = (stresses?.length ?? 0) > 0;
  return {
    kind: "word",
    plain,
    word,
    vowelCount: countVowels(word),
    marked,
    isMarked,
    stresses: marked,
  };
}

function readOther(sign: string): SignItem {
  const known = LIKE_KNOWN[sign] ?? sign;
  return { kind: "sign", text: KNOWN_SIGNS.includes(known) ? known : " " };
}

/** Cuts a text. "ѝ" and "ѐ" become a letter and its mark. */
export function cutItems(text: string): readonly Item[] {
  const apart = text.normalize("NFC").replace(/[ѝЍѐЀ]/g, (letter) => letter.normalize("NFD"));
  return Array.from(apart.matchAll(PIECES)).flatMap(({ groups = {} }): readonly Item[] => {
    const { word, latin, digits, other = "" } = groups;
    if (word !== undefined) return [readWord(word)];
    if (latin !== undefined) return [{ kind: "latin", text: latin.replace(/\s+/g, " ") }];
    if (digits !== undefined) return readDigits(digits);
    return [readOther(other)];
  });
}
