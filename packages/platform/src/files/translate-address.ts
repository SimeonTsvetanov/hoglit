// Where a few words are translated: the page of Google Translate, which also opens its app where a phone has it.

/**
 * As many letters as the address carries. In an address a Cyrillic letter takes six signs, and a server reads only so many: a longer
 * text is cut here, at the end of a word where there is one.
 */
export const MOST_TRANSLATED_LETTERS = 1500;

/**
 * Returns the address that shows these words in Google Translate. The language of the words is found there.
 *
 * @param into - The language to read them in, as a code such as "bg".
 *
 * @example
 * translateAddress("Морето беше тихо.", "en");
 * // "https://translate.google.com/?sl=auto&tl=en&text=…&op=translate"
 */
export function translateAddress(text: string, into: string): string {
  const query = new URLSearchParams({ sl: "auto", tl: into, text: shorten(text), op: "translate" });
  return `https://translate.google.com/?${query.toString()}`;
}

function shorten(text: string): string {
  const words = text.trim();
  // By letters and not by the pieces of a string: half of an emoji is no sign.
  const letters = Array.from(words);
  if (letters.length <= MOST_TRANSLATED_LETTERS) return words;
  const cut = letters.slice(0, MOST_TRANSLATED_LETTERS).join("");
  const end = cut.search(/\s\S*$/u);
  return end > 0 ? cut.slice(0, end) : cut;
}
