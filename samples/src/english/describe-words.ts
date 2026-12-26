// Writes the entries of the English dictionary: what a word means as each part of speech, the most common meaning first, each with
// one or two examples and the words that mean the same.
import type { DictionaryWord } from "../make-dictionary.ts";
import { IRREGULAR_FORMS } from "./irregular-forms.ts";
import type { Meaning, WordUse } from "./read-wordnet.ts";
import { SMALL_WORDS } from "./small-words.ts";

/** More of them fill the page and help nobody. */
const [MOST_EXAMPLES, MOST_SYNONYMS] = [2, 6];

/** Returns the entries. Words that mean exactly the same in every way share one: "motorcar" leads to "car" only if all is alike. */
export function describeWords(
  words: ReadonlyMap<string, readonly WordUse[]>,
): readonly DictionaryWord[] {
  const byText = new Map<string, string[]>();
  for (const [word, uses] of words) {
    const text = [writeSmallWord(word), ...uses.map((use) => writeUse(word, use))].join("");
    byText.set(text, [...(byText.get(text) ?? []), word]);
  }
  for (const { words: alike, part, text } of SMALL_WORDS) {
    const missing = alike.filter((word) => !words.has(word));
    if (missing.length > 0) byText.set(writeList(part, [escape(text)]), missing);
  }
  return Array.from(byText, ([text, [word = "", ...others]]) => ({
    word,
    text,
    others: [...others, ...[word, ...others].flatMap((each) => IRREGULAR_FORMS.get(each) ?? [])],
  }));
}

/** What a small word means besides, when WordNet knows it too: "might" is a noun there. */
function writeSmallWord(word: string): string {
  const small = SMALL_WORDS.find(({ words }) => words.includes(word));
  return small === undefined ? "" : writeList(small.part, [escape(small.text)]);
}

function writeUse(word: string, { part, meanings }: WordUse): string {
  return writeList(
    part,
    meanings.map((meaning) => writeMeaning(word, meaning)),
  );
}

const writeList = (part: string, points: readonly string[]): string =>
  `<b>${part}</b><ol>${points.map((point) => `<li>${point}</li>`).join("")}</ol>`;

function writeMeaning(word: string, { text, examples, words }: Meaning): string {
  const lines = examples.slice(0, MOST_EXAMPLES).map((example) => `<ex>“${escape(example)}”</ex>`);
  const alike = words.filter((other) => other.toLowerCase() !== word).slice(0, MOST_SYNONYMS);
  const synonyms = alike.length === 0 ? "" : `<ex>= ${escape(alike.join(", "))}</ex>`;
  return escape(text) + lines.join("") + synonyms;
}

const escape = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
