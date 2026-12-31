// Letters said by their names, and words in capitals: "ДДС", "USB", "Б.". And letters of other alphabets in Bulgarian ones.
import type { Lists } from "../lists.ts";
import { sayNumber } from "./numbers.ts";
import { IN_WORD, pattern, type Rule, stressLastVowel } from "./rules.ts";

/** Reads "А:а Б:бе": what is written, and how it is said. */
const readPairs = (pairs: string): ReadonlyMap<string, string> =>
  new Map(
    pairs.split(" ").map((pair) => {
      const [written = "", said = ""] = pair.split(":");
      return [written, said];
    }),
  );

const NAMES = readPairs(
  "А:а Б:бе В:ве Г:ге Д:де Е:е Ж:же З:зе И:и Й:й К:ка Л:ле М:ме Н:не О:о П:пе Р:ре С:се Т:те У:у Ф:фе Х:ха Ц:це Ч:че Ш:ше Щ:ще Ъ:ъ Ю:ю Я:я",
);
const LATIN_NAMES = readPairs(
  "A:ей B:би C:си D:ди E:и F:еф G:джи H:ейч I:ай J:джей K:кей L:ел M:ем N:ен O:о P:пи Q:кю R:ар S:ес T:ти U:ю V:ви W:да\u0300бълю X:екс Y:уа\u0300й Z:зет",
);

/** Returns the name of one letter, Bulgarian or Latin. */
export const nameLetter = (letter: string): string | undefined =>
  NAMES.get(letter.toUpperCase()) ?? LATIN_NAMES.get(letter.toUpperCase());

/** Says every letter of a word by its name. The last one is stressed. */
export function spell(word: string): string {
  const names = Array.from(word).map((letter) => NAMES.get(letter) ?? letter.toLowerCase());
  return [...names.slice(0, -1), stressLastVowel(names.at(-1) ?? "")].join(" ");
}

/** The same for capitals of the Latin alphabet, with a number behind them: "MP3". */
export function spellLatin(word: string): string {
  const [, letters = "", digits = ""] = /^([A-Z]+)(\d*)$/.exec(word) ?? [];
  const names = Array.from(letters).map((letter) => LATIN_NAMES.get(letter) ?? "");
  if (digits !== "") return [...names, sayNumber(Number(digits), "m")].join(" ");
  const last = names.at(-1) ?? "";
  return [...names.slice(0, -1), last.includes("\u0300") ? last : stressLastVowel(last)].join(" ");
}

/** With what a Bulgarian syllable can begin. */
const BEGINNINGS = new Set([
  "",
  ..."б бд бл бр в вб вг вгл вгн вгр вд вдл вж вз взр вк вкл вл вм вн вп впл впр вр вс всл всм вст вт втв втр вц вч вш г гв гл гм гн гр д дв дж дз дл дн др ж жв жл жр з зв здр зл зм зн зр й к кв кл км кн кр кс л м мл мн мр н нр п пл пн пр пс пт пч р с сб сбл сбр св свл свр сг сгл сгр сд сдр ск скв скл скр сл см смр сн сп спл спр ср ст стр сф сх схв схр сц сч т тв тл тр ф фл фр х хв хвр хл хр ц цв цр ч чл чр ш шв шк шл шм шп щ щр".split(
    " ",
  ),
]);
const VOWEL = "аеиоуъюя";

/** Whether capitals can be read as a word, as "НАТО" can and "БНТ" cannot. */
function isReadable(capitals: string): boolean {
  const word = capitals.toLowerCase();
  if (word.length < 3 || !new RegExp(`[${VOWEL}]`).test(word)) return false;
  const [between = "", ...others] = word.split(new RegExp(`[${VOWEL}]+`));
  if (!BEGINNINGS.has(between) || others.some((group) => group.length > 2)) return false;
  if ((word.match(new RegExp(`[${VOWEL}]{2,}`, "g")) ?? []).some(hasTwice)) return false;
  return !new RegExp(`^[${VOWEL}][^${VOWEL}]{2}$`).test(word);
}

const hasTwice = (letters: string): boolean => new Set(letters).size < letters.length;

const SAID_AS_WORDS = new Set(
  "STOP SALE HELP WOW LOVE GAME OVER FREE OPEN CLOSED EXIT BOSS PUSH PULL YES NEW HELLO THE END SORRY PLEASE POLICE TAXI HOTEL".split(
    " ",
  ),
);

function isReadableLatin(capitals: string): boolean {
  const word = capitals.toLowerCase();
  const vowels = word.match(/[aeiouy]/g) ?? [];
  return word.length >= 4 && vowels.length >= 2 && !/[^aeiouy\d]{3}|\d/.test(word);
}

function sayLatinCapitals(word: string, lists: Lists): string {
  if (word === "OK") return "оке\u0300й";
  const known = lists.latinCapitals.get(word);
  if (known !== undefined) return known;
  return SAID_AS_WORDS.has(word) || isReadableLatin(word) ? word.toLowerCase() : spellLatin(word);
}

/** Latin capitals: from the list, as a word, or letter by letter. */
export const latinCapitals = (lists: Lists): readonly Rule[] => [
  {
    find: pattern(
      String.raw`(?<![${IN_WORD}+\-])(?:[A-Z]{2,6}\d{0,3}|[A-Z]\d{1,3}|WiFi)(?![${IN_WORD}+])`,
    ),
    say: ({ whole }) => sayLatinCapitals(whole, lists),
  },
  {
    find: pattern(String.raw`(?<=[\u0300а-я])-([A-Z])(?![${IN_WORD}+])`),
    say: ({ parts: [letter = ""] }) => ` ${spellLatin(letter)}`,
  },
];

function sayCapitals(word: string, lists: Lists): string {
  const known = lists.capitals.get(word);
  if (known !== undefined) return known;
  const small = word.toLowerCase();
  return (word.length >= 4 && lists.words.has(small)) || isReadable(word) ? small : spell(word);
}

const NO_LETTER = "[^а-яА-ЯёЁѝЍѐЀ]";
const NOT_MARKED = String.raw`[${IN_WORD}+\u0300\u0301\u0331]`;

/** Bulgarian capitals, and single letters that are no word. */
export const bulgarianCapitals = (lists: Lists): readonly Rule[] => [
  {
    find: pattern(`(?<!${NOT_MARKED})[А-ЯЍ]{2,6}(?!${NOT_MARKED})`),
    say: ({ whole }) => sayCapitals(whole, lists),
  },
  {
    find: pattern(`(^|${NO_LETTER})([БГДЖЗЙКЛМНПРТФХЦЧШЩ])(?![а-яА-ЯёЁѝЍѐЀ])`),
    say: ({ parts: [before = "", letter = ""] }) => before + spell(letter),
  },
  {
    // "В" and "С" are words too: they are letters only between quotes.
    find: pattern(`([„“"«'])([ВС])([“”"»'])`),
    say: ({ parts: [opened = "", letter = "", closed = ""] }) => opened + spell(letter) + closed,
  },
];

const FOREIGN = readPairs(
  "ы:и э:е ў:у і:и ї:и є:е ґ:г ј:й љ:ль њ:нь ћ:ч ђ:дж џ:дж ѓ:г ќ:к ѕ:дз ѣ:е ѫ:ъ ѭ:я ѧ:е ѩ:е ѳ:ф ѵ:и ѡ:о ѯ:кс ѱ:пс",
);

const isCapital = (letter: string): boolean => /^\p{Lu}$/u.test(letter);

function writeForeign(letter: string, before: string, after: string): string {
  const small = letter.toLowerCase();
  const said = small === "ё" ? sayYo(before) : (FOREIGN.get(small) ?? "");
  if (letter === small) return said;
  const isAllCapitals = isCapital(after) || (isCapital(before) && !/^\p{L}/u.test(after));
  return isAllCapitals ? said.toUpperCase() : said.slice(0, 1).toUpperCase() + said.slice(1);
}

const sayYo = (before: string): string => (/[бвгджзклмнпрстфхцчшщ]/i.test(before) ? "ьо" : "йо");

/** Letters of Russian, Serbian, Ukrainian, and of Bulgarian as it was written before 1945. */
export const FOREIGN_LETTERS: Rule = {
  find: pattern("[Ё-ЌЎЏЫЭыэё-ќў-ӿ]"),
  say: ({ whole, before, after }) => writeForeign(whole, before.slice(-1), after.slice(0, 1)),
};
