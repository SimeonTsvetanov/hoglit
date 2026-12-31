// Writes a text as it is said: numbers, dates, money, short forms, signs and capitals become Bulgarian words.
import type { Lists } from "../lists.ts";
import { compoundWords, SPOKEN_NUMBERS } from "./compounds.ts";
import { DATE_RULES, isShortDate } from "./dates.ts";
import { bulgarianCapitals, FOREIGN_LETTERS, latinCapitals } from "./letters.ts";
import { A_NUMBER, readDigits, readNumber, sayFraction, sayNumber } from "./numbers.ts";
import { EDGE, follow, followAll, IN_WORD, pattern, type Rule } from "./rules.ts";
import { ROMAN_RULES } from "./roman.ts";
import { SHORT_FORM_RULES } from "./short-forms.ts";
import { partsThousands, UNIT_RULES } from "./units.ts";

/** Fewer digits are no telephone. */
const PHONE_DIGITS = 8;

function sayPhone(groups: readonly string[]): string {
  return groups
    .map((group) =>
      group.startsWith("+") ? `плюс ${sayNumber(Number(group.slice(1)))}` : sayFraction(group),
    )
    .join(", ");
}

const PHONE: Rule = {
  find: pattern(
    String.raw`(?<![${IN_WORD}+])(?<!\d[ \u00a0])(\+359|0\d{1,3})((?:[ \u00a0\-/]\d{2,4}){1,4})(?![${IN_WORD}])|(?<![${IN_WORD}+])(0[89]\d{8})(?![${IN_WORD}])`,
  ),
  say: ({ whole, parts: [first = "", others = "", mobile = ""] }) => {
    if (mobile !== "") return sayPhone([mobile.slice(0, 4), mobile.slice(4, 7), mobile.slice(7)]);
    const groups = [first, ...others.slice(1).split(/[ \u00a0\-/]/)];
    const digits = groups.filter((group) => !group.startsWith("+")).join("").length;
    return digits < PHONE_DIGITS ? whole : sayPhone(groups);
  },
};

const CYRILLIC = /[А-Яа-яЀ-ЏѐѝЍ]/;
const CYRILLIC_VOWEL = "аеиоуъюяАЕИОУЪЮЯ";

/** A "+" before a vowel is a stress that somebody has marked: "муз+ика". Between letters it is nothing. */
const PLUS_RULES: readonly Rule[] = [
  { find: pattern(`\`(?=[${CYRILLIC_VOWEL}])`), say: () => "+" },
  {
    find: pattern(String.raw`\+`),
    say: ({ before, after }) => {
      const [left, right] = [before.slice(-1), after.slice(0, 1)];
      const isMark = right !== "" && CYRILLIC_VOWEL.includes(right);
      if (isMark && (!/[\p{L}\p{N}_+]/u.test(left) || CYRILLIC.test(left))) return "+";
      return CYRILLIC.test(left) || CYRILLIC.test(right) ? "" : " плюс ";
    },
  },
];

const SIGN_RULES: readonly Rule[] = [
  { find: pattern(String.raw`\s*=\s*`), say: () => " равно " },
  { find: pattern(String.raw`\s*@\s*`), say: () => " кльомба " },
  { find: pattern("#"), say: () => " диез " },
];

/** Below zero. A plain "-" counts only before degrees: before another number it can be the dash of somebody who speaks. */
const MINUS: Rule = {
  find: pattern(
    String.raw`\u2212(?=\d)|(?<![${IN_WORD}])-(?=\d+(?:[.,]\d+)?[ \u00a0]?(?:°|градус))`,
  ),
  say: () => "минус ",
};

/** What is left of the numbers once dates and units have taken theirs. */
const NUMBER_RULES: readonly Rule[] = [
  {
    find: pattern(String.raw`(?<![${IN_WORD}.,])(${A_NUMBER})([.,])(\d+)${EDGE}(?![.,]\d)`),
    say: ({ whole, parts: [number = "", mark = "", digits = ""], before, after }) => {
      if (mark === "." && isShortDate(number, digits, before, after)) return whole;
      if (partsThousands(number, mark, digits)) return sayNumber(Number(number + digits));
      return `${sayNumber(readNumber(number))} цяло и ${sayFraction(digits)}`;
    },
  },
  {
    find: pattern(String.raw`(?<![${IN_WORD}.,])(${A_NUMBER})(?![${IN_WORD}])`),
    say: ({ whole }) =>
      /^\d{13,}$/.test(whole) ? readDigits(whole) : sayNumber(readNumber(whole)),
  },
];

/** Returns the function that writes out a text. The order of the rules matters: each takes what those before it have left. */
export function createWriter(lists: Lists): (text: string) => string {
  const rules = [
    PHONE,
    MINUS,
    ...PLUS_RULES,
    ...SIGN_RULES,
    ...DATE_RULES,
    ...UNIT_RULES,
    ...NUMBER_RULES,
    ...SHORT_FORM_RULES,
    ...ROMAN_RULES,
    ...latinCapitals(lists),
    ...bulgarianCapitals(lists),
    SPOKEN_NUMBERS,
  ];
  const compounds = compoundWords(lists);
  return (text) => followAll(follow(follow(text, FOREIGN_LETTERS), compounds), rules);
}
