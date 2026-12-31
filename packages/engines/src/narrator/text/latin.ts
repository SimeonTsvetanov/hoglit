// Latin words as a Bulgarian would write what is heard: from the list, or letter by letter.
import type { Lists } from "../lists.ts";
import { spellLatin } from "./letters.ts";

const LETTERS = Object.entries({
  sh: "ш",
  ch: "ч",
  zh: "ж",
  ts: "ц",
  ya: "я",
  yu: "ю",
  ph: "ф",
  th: "т",
  oo: "у",
  ee: "и",
  ck: "к",
  qu: "кв",
  a: "а",
  b: "б",
  c: "к",
  d: "д",
  e: "е",
  f: "ф",
  g: "г",
  h: "х",
  i: "и",
  j: "дж",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  q: "к",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  v: "в",
  w: "у",
  x: "кс",
  y: "и",
  z: "з",
});

/** Between "Mac" and "Book", between "HTML" and "Page", before and behind a number. */
const PARTS =
  /(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[A-Za-z])(?=\d)|(?<=\d)(?=[A-Za-z])/;

/** Writes a word that no list has. A letter with an accent is that letter, and what no Bulgarian letter fits is left out. */
function writeByLetters(word: string): string {
  const plain = word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return LETTERS.reduce(
    (written, [latin, letter]) => written.replaceAll(latin, letter),
    plain,
  ).replace(/[À-ɏ’]/g, "");
}

function writeWord(word: string, lists: Lists, isPart = false): string {
  const small = word.toLowerCase();
  const known = lists.english.get(small);
  if (known !== undefined) return known;
  const owner = small.endsWith("'s") ? lists.english.get(small.slice(0, -2)) : undefined;
  if (owner !== undefined) return `${owner}с`;
  if (/^[A-Z]{2,5}$/.test(word)) return spellLatin(word);
  const parts = isPart ? [word] : word.split(PARTS);
  return parts.length > 1
    ? parts.map((part) => writeWord(part, lists, true)).join(" ")
    : writeByLetters(word);
}

/** Writes several words. The stresses that the list knows are marked. */
export const writeLatin = (text: string, lists: Lists): string =>
  text
    .split(" ")
    .map((word) => writeWord(word, lists))
    .join(" ");
