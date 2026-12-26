// Under which words a dictionary could have the one that stands in the book: "rabbits" is under "rabbit", "книгите" under
// "книга". These are guesses by the ending, tried one after another until the dictionary knows one; a wrong guess is mostly no
// word at all. What no ending tells, such as "went", a dictionary has to name itself.
import { foldText } from "../text/index.ts";

/** An ending, and what can stand in its place. */
type Ending = readonly [ending: string, instead: readonly string[]];

/** English: more than one, the forms of a verb, and those that compare. */
const ENGLISH: readonly Ending[] = [
  ["ies", ["y", "ie"]],
  ["ves", ["f", "fe", "ve"]],
  ["men", ["man"]],
  ["es", ["", "e"]],
  ["s", [""]],
  ["ied", ["y", "ie"]],
  ["ed", ["", "e"]],
  ["ying", ["y", "ie"]],
  ["ing", ["", "e"]],
  ["ier", ["y"]],
  ["iest", ["y"]],
  ["er", ["", "e"]],
  ["est", ["", "e"]],
  ["ily", ["y"]],
  ["ly", ["", "le"]],
];

/** Bulgarian: "the" is an ending; then more than one; then the forms of a verb, which a dictionary has under "I". */
const BULGARIAN: readonly Ending[] = [
  ["ията", ["ия"]],
  ["ият", ["", "и"]],
  ["ия", ["", "и"]],
  ["ът", [""]],
  ["ят", ["", "й"]],
  ["та", [""]],
  ["то", [""]],
  ["те", [""]],
  ["ове", [""]],
  ["еве", ["", "й"]],
  ["ища", ["о", "е", ""]],
  ["ета", ["е"]],
  ["ци", ["к", "ка", "ец"]],
  ["зи", ["г", "га"]],
  ["си", ["х", "ха"]],
  ["ни", ["ен", "на", "но"]],
  ["на", ["ен"]],
  ["но", ["ен"]],
  ["ки", ["ък", "ка"]],
  ["ка", ["ък"]],
  ["ко", ["ък"]],
  ["ри", ["ър"]],
  ["и", ["", "а", "я", "о", "е", "ия"]],
  ["а", ["", "о"]],
  ["я", ["", "й", "е"]],
  ["о", [""]],
  ["ейки", ["а", "я"]],
  ["айки", ["ам"]],
  ["ваше", ["вам"]],
  ["ахме", ["ам", "а"]],
  ["ихме", ["я", "а"]],
  ["яхме", ["я", "а"]],
  ["охме", ["а"]],
  ["ахте", ["ам", "а"]],
  ["ихте", ["я", "а"]],
  ["аха", ["а", "ам"]],
  ["яха", ["я", "а"]],
  ["ха", ["", "а", "я", "м"]],
  ["еше", ["а", "я"]],
  ["яше", ["я"]],
  ["аше", ["ам", "а"]],
  ["иха", ["я", "а"]],
  ["их", ["я", "а"]],
  ["ах", ["а", "ам"]],
  ["ях", ["я", "а"]],
  ["ете", ["а", "я"]],
  ["ите", ["я", "а"]],
  ["ате", ["ам"]],
  ["еш", ["а", "я"]],
  ["иш", ["я", "а"]],
  ["аш", ["ам"]],
  ["ем", ["а", "я"]],
  ["им", ["я", "а"]],
  ["аме", ["ам"]],
  ["ят", ["я"]],
  ["ат", ["а", "ам"]],
  ["ал", ["а", "ам"]],
  ["ил", ["я", "а"]],
  ["ял", ["я"]],
  ["ла", ["л"]],
  ["ли", ["л"]],
  ["ло", ["л"]],
  ["е", ["", "а", "я"]],
  ["ен", ["а", "я"]],
  ["ан", ["ам", "а"]],
];

/** A form has so many letters at least. */
const SHORTEST = 2;

/** An ending can stand behind another: "книгите" is "книги" with "the", and "книги" is more than one "книга". */
const ROUNDS = 2;

/**
 * Lists the words to try, folded as `foldText` does it: first the word itself, then its likely forms. A few words together,
 * such as "white rabbit", have only the last one changed.
 *
 * @param language - That of the text, such as "bg-BG". The endings of an unknown one are not known, and only the word is tried.
 *
 * @example
 * formsToTry("Rabbits", "en"); // ["rabbits", "rabbit"]
 */
export function formsToTry(words: string, language: string): readonly string[] {
  const whole = foldText(words);
  const from = whole.lastIndexOf(" ") + 1;
  const [before, last] = [whole.slice(0, from), whole.slice(from)];
  const found = new Set([last]);
  const owned = foldText(words.replace(/[’']s\b/gu, "")).slice(from); // "Alice's"
  if (owned !== "") found.add(owned);
  let ring: readonly string[] = [...found];
  const endings = endingsOf(language);
  for (let round = 0; round < ROUNDS; round += 1) {
    ring = ring.flatMap((word) => withoutEnding(word, endings)).filter((word) => !found.has(word));
    for (const word of ring) found.add(word);
  }
  return [...found].map((word) => before + word);
}

function endingsOf(language: string): readonly Ending[] {
  const [first = ""] = language.toLowerCase().split("-");
  if (first === "en") return ENGLISH;
  return first === "bg" ? BULGARIAN : [];
}

function withoutEnding(word: string, endings: readonly Ending[]): readonly string[] {
  return endings.flatMap(([ending, instead]) => {
    const stem = word.slice(0, -ending.length);
    if (!word.endsWith(ending)) return [];
    // "running" and "stopped": the letter before the ending is there twice.
    const isDoubled = /([b-df-hj-np-tv-z])\1$/.test(stem) && /^(ing|ed|er|est)$/.test(ending);
    const forms = [...(isDoubled ? [stem.slice(0, -1)] : []), ...instead.map((end) => stem + end)];
    return stem === "" ? [] : forms.filter((form) => form.length >= SHORTEST);
  });
}
