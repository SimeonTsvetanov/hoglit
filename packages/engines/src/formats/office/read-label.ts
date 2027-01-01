// What stands in front of a line of a list. An RTF writes it out for programs that cannot count, and for a DOC we count.
import type { ListLine } from "./nest-lists.ts";

/** How a line is numbered. */
export type LineNumber = Pick<ListLine, "type" | "number">;

const DOT = /^[\u2022\u00b7\u25cf\u25cb\u25aa\u25a0\u2013\u2014o-]$/;

/**
 * Reads a label that HTML writes by itself, too: a dot, "3.", "b)" or "iv.". Any other one has to stay in the text.
 *
 * @param before - The line before it in the same list. Only it tells whether "c." is a letter or the Roman 100.
 */
export function readLabel(label: string, before: LineNumber | undefined): LineNumber | undefined {
  if (DOT.test(label)) return { type: undefined, number: 1 };
  const [, digits, letters] = /^(?:(\d{1,4})|([a-z]{1,8}))[.)]$/i.exec(label) ?? [];
  if (digits !== undefined) return { type: "1", number: Number(digits) };
  if (letters === undefined) return undefined;
  const small = letters.toLowerCase();
  if (small !== letters && letters.toUpperCase() !== letters) return undefined;
  const isSmall = small === letters;
  const roman: LineNumber = { type: isSmall ? "i" : "I", number: readRoman(small) };
  const letter: LineNumber = { type: isSmall ? "a" : "A", number: small.charCodeAt(0) - 96 };
  const [first, second] = small === "i" ? [roman, letter] : [letter, roman];
  const canBe = [first, second].filter((one) =>
    one === roman ? roman.number > 0 : small.length === 1,
  );
  const goesOn = (one: LineNumber): boolean =>
    before !== undefined && one.type === before.type && one.number === before.number + 1;
  return canBe.find(goesOn) ?? canBe[0];
}

const VALUES: Readonly<Record<string, number>> = {
  i: 1,
  v: 5,
  x: 10,
  l: 50,
  c: 100,
  d: 500,
  m: 1000,
};

/** Reads a Roman number in small letters. 0 for what is none. */
function readRoman(letters: string): number {
  const values = Array.from(letters, (letter) => VALUES[letter] ?? 0);
  if (values.includes(0)) return 0;
  return values.reduce(
    (sum, value, at) => sum + (value < (values[at + 1] ?? 0) ? -value : value),
    0,
  );
}
