// Latin letters that stand in a Bulgarian word because they look the same: "кòла" with a Latin "ò", as old books on paper become
// when a computer reads them.

const PAIRS = new Map(Object.entries({ a: "а", e: "е", o: "о", p: "р", c: "с", y: "у", x: "х" }));

/** A word with letters of both kinds. */
const MIXED = /(?=\p{L}*\p{Script=Cyrillic})(?=\p{L}*\p{Script=Latin})\p{L}+/gu;

/** Writes one letter in Bulgarian. An accent stays behind it, as the mark of a stress. */
function writeLetter(letter: string): string {
  const [plain = "", ...accents] = letter.normalize("NFD");
  const pair = PAIRS.get(plain.toLowerCase());
  if (pair === undefined) return letter;
  return (plain === plain.toLowerCase() ? pair : pair.toUpperCase()) + accents.join("");
}

/** Writes such words with Bulgarian letters only. A letter that has no pair stays. */
export const replaceLookAlikes = (text: string): string =>
  text.replace(MIXED, (word) => Array.from(word).map(writeLetter).join(""));
