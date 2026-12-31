// Roman numbers, up to 39: "глава IV", "XX век".
import { type Gender, sayPlace } from "./numbers.ts";
import { IN_WORD, pattern, type Found, type Rule } from "./rules.ts";

const A_ROMAN = "X{0,3}(?:IX|IV|V?I{0,3})";
const VALUES: Readonly<Record<string, number>> = { I: 1, V: 5, X: 10 };

/** Returns the number, or nothing when these letters are none. */
export function readRoman(written: string): number | undefined {
  if (written === "" || !new RegExp(`^${A_ROMAN}$`).test(written)) return undefined;
  const values = Array.from(written).map((letter) => VALUES[letter] ?? 0);
  return values.reduce(
    (sum, value, at) => sum + (value < (values[at + 1] ?? 0) ? -value : value),
    0,
  );
}

const listOf = (words: string): ReadonlySet<string> => new Set(words.split(" "));
const WOMEN = listOf("глава част книга серия песен сцена картина точка година световна олимпиада");
const CHILDREN = listOf("действие издание поле ниво място");
const COUNTED = listOf("глава част том книга клас действие песен раздел");

function genderOf(before: string, behind: string): Gender {
  if (WOMEN.has(before) || WOMEN.has(behind)) return "f";
  if (CHILDREN.has(before) || CHILDREN.has(behind)) return "n";
  return behind.length >= 3 && /[ая]$/.test(behind) && !behind.startsWith("век") ? "f" : "m";
}

/** One letter alone is a number only behind a name, "Борис I", or beside something that is counted. */
function isNumber(name: string, before: string, behind: string, after: string): boolean {
  return (
    COUNTED.has(before) ||
    COUNTED.has(behind) ||
    /(?:^|[\s„“"«(])[А-Я][а-я]+\s$/u.test(name) ||
    /^\s+(?:век|в\.)/u.test(after)
  );
}

const NOT_BEFORE = `(?<![${IN_WORD}+])`;
const NOT_BEHIND = `(?![${IN_WORD}+])`;

/** A Cyrillic "Х" becomes a Latin one, then each number is said as a place. */
export const ROMAN_RULES: readonly Rule[] = [
  {
    find: pattern(`${NOT_BEFORE}[ХXIV]*Х[ХXIV]*${NOT_BEHIND}`),
    say: ({ whole }: Found): string => {
      const latin = whole.replaceAll("Х", "X");
      return whole.length >= 2 && readRoman(latin) !== undefined ? latin : whole;
    },
  },
  {
    find: pattern(
      String.raw`((?:[А-Яа-я]+\s+)?)${NOT_BEFORE}(?=[IVX])(${A_ROMAN})${NOT_BEHIND}(\s+[А-Яа-я]+)?`,
    ),
    say: ({
      whole,
      parts: [first = "", written = "", last = ""],
      before,
      after,
    }: Found): string => {
      const value = readRoman(written);
      if (value === undefined) return whole;
      const [word, next] = [first.trim().toLowerCase(), last.trim().toLowerCase()];
      if (written.length === 1 && !isNumber(before + first, word, next, last + after)) return whole;
      return first + sayPlace(value, genderOf(word, next)) + last;
    },
  },
];
