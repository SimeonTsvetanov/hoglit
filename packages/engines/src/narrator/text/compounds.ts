// Words that are said otherwise than they are written: "единадесет" as "единайсет", and long words of two parts as two words.
import type { Lists } from "../lists.ts";
import { countVowels, EDGE, pattern, type Rule } from "./rules.ts";

const NUMBERS: readonly (readonly [string, string])[] = [
  ["двадесет", "двайсет"],
  ["тридесет", "трийсет"],
  ["четиридесет", "четирсет"],
  ["петдесет", "педесет"],
  ["шестдесет", "шейсет"],
  ["деветдесет", "деведесет"],
  ["четиристотин", "четри стотин"],
  ["петстотин", "пет стотин"],
  ["шестстотин", "шест стотин"],
  ["седемстотин", "седем стотин"],
  ["осемстотин", "осем стотин"],
  ["деветстотин", "девет стотин"],
];
const TEENS = "едина двана трина четирина петна шестна седемна осемна деветна".split(" ");
const ENDINGS = ["и", "а", "о", "ия", "ият", "ата", "ото", "ите"];

const SPOKEN = new Map<string, string>([
  ...NUMBERS,
  ...TEENS.map((teen) => [`${teen}десет`, `${teen}йсет`] as const),
  ...TEENS.flatMap((teen) =>
    ENDINGS.flatMap((ending) => [
      [`${teen}десет${ending}`, `${teen}йст${ending}`] as const,
      [`${teen}йсет${ending}`, `${teen}йст${ending}`] as const,
    ]),
  ),
]);

function likeBefore(word: string, said: string): string {
  if (word === word.toUpperCase()) return said.toUpperCase();
  const isCapital = word.slice(0, 1) !== word.slice(0, 1).toLowerCase();
  return isCapital ? said.slice(0, 1).toUpperCase() + said.slice(1) : said;
}

/** The long forms of the numbers, as people say them. */
export const SPOKEN_NUMBERS: Rule = {
  find: pattern(
    `${EDGE}(${[...SPOKEN.keys()].toSorted((a, b) => b.length - a.length).join("|")})${EDGE}`,
    "i",
  ),
  say: ({ whole }) => likeBefore(whole, SPOKEN.get(whole.toLowerCase()) ?? whole),
};

const FIRST_PARTS = new Set(
  "много малко няколко добре после радио видео аудио фото кино авто био еко евро аеро гео термо теле турбо техно вице хидро електро микро макро нано мото моно стерео метео агро ретро псевдо крипто синьо жълто червено бяло черно зелено сиво розово кафяво оранжево лилаво златисто сребристо тъмно светло бледо ярко".split(
    " ",
  ),
);
const NO_SECOND_PART = /^(?:граф|грам|метър|метр|биограф|пейк|полите|полия|тата$)/;

/** The longest first part that leaves a word behind it, or nothing. */
function splitCompound(word: string, lists: Lists): string {
  if (lists.words.has(word) || lists.severalStresses.has(word)) return word;
  for (let at = word.length - 4; at > 2; at -= 1) {
    const [first, second] = [word.slice(0, at), word.slice(at)];
    const isSplit =
      FIRST_PARTS.has(first) &&
      second.length >= 5 &&
      countVowels(first) >= 2 &&
      countVowels(second) >= 2 &&
      !NO_SECOND_PART.test(second) &&
      lists.words.has(second);
    if (isSplit) return `${first} ${second}`;
  }
  return word;
}

const NOT_BESIDE = String.raw`[\u0400-\u04ff\u0300\u0301\u0331+]`;

/** "синьозелен" has two stresses, so it is said as two words. */
export const compoundWords = (lists: Lists): Rule => ({
  find: pattern(`(?<!${NOT_BESIDE})[а-я]{7,}(?!${NOT_BESIDE})`),
  say: ({ whole }) => splitCompound(whole, lists),
});
