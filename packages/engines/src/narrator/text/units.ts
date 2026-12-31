// What stands behind a number, or alone: metres, levs, hours.
import { type Gender, readNumber, sayFraction, sayNumber, A_NUMBER } from "./numbers.ts";
import { IN_WORD, pattern, type Found, type Rule, stopBefore } from "./rules.ts";

/** One, several, and which form the number takes. */
type Unit = readonly [one: string, several: string, gender: Gender];

const SQUARE_METRE: Unit = ["квадратен метър", "квадратни метра", "m"];
const SQUARE_KILOMETRE: Unit = ["квадратен километър", "квадратни километра", "m"];
const SQUARE_CENTIMETRE: Unit = ["квадратен сантиметър", "квадратни сантиметра", "m"];
const CUBIC_METRE: Unit = ["кубичен метър", "кубични метра", "m"];
const CUBIC_CENTIMETRE: Unit = ["кубичен сантиметър", "кубични сантиметра", "m"];
const KILOMETRE_AN_HOUR: Unit = ["километър в час", "километра в час", "m"];
const METRE_A_SECOND: Unit = ["метър в секунда", "метра в секунда", "m"];
const GRAM: Unit = ["грам", "грама", "m"];
const KILOWATT: Unit = ["киловат", "киловата", "m"];
const KILOWATT_HOUR: Unit = ["киловатчас", "киловатчаса", "m"];
const LEV: Unit = ["лев", "лева", "m"];
const EURO: Unit = ["евро", "евро", "n"];
const DEGREE: Unit = ["градус", "градуса", "m"];

/** Each group: the unit, how several are called without a number (when it is ever written so), and how it is written. */
const UNITS: readonly (readonly [Unit, string | undefined, readonly string[]])[] = [
  [["процент", "процента", "m"], undefined, ["%"]],
  [LEV, undefined, ["лв.", "лв"]],
  [EURO, undefined, ["€", "евро"]],
  [["долар", "долара", "m"], undefined, ["$"]],
  [["километър", "километра", "m"], undefined, ["км"]],
  [["килограм", "килограма", "m"], undefined, ["кг"]],
  [["метър", "метра", "m"], undefined, ["м"]],
  [["сантиметър", "сантиметра", "m"], undefined, ["см"]],
  [["милиметър", "милиметра", "m"], undefined, ["мм"]],
  [["година", "години", "f"], undefined, ["г."]],
  [["часа", "часа", "m"], undefined, ["ч."]],
  [["минута", "минути", "f"], undefined, ["мин."]],
  [["секунда", "секунди", "f"], undefined, ["сек."]],
  [DEGREE, undefined, ["°C", "°"]],
  [["милион", "милиона", "m"], undefined, ["млн."]],
  [["милиард", "милиарда", "m"], undefined, ["млрд."]],
  [["литър", "литра", "m"], undefined, ["л"]],
  [["милилитър", "милилитра", "m"], undefined, ["мл"]],
  [GRAM, undefined, ["гр.", "гр"]],
  [["милиграм", "милиграма", "m"], undefined, ["мг"]],
  [["хектар", "хектара", "m"], undefined, ["ха"]],
  [["декар", "декара", "m"], undefined, ["дка"]],
  [SQUARE_METRE, "квадратни метри", ["м²", "м2", "кв. м.", "кв.м.", "кв. м", "кв.м"]],
  [SQUARE_KILOMETRE, "квадратни километри", ["км²", "км2", "кв. км", "кв.км"]],
  [SQUARE_CENTIMETRE, "квадратни сантиметри", ["см²", "см2"]],
  [CUBIC_METRE, "кубични метри", ["м³", "м3", "куб. м", "куб.м"]],
  [CUBIC_CENTIMETRE, "кубични сантиметри", ["см³", "см3"]],
  [KILOMETRE_AN_HOUR, "километри в час", ["км/ч", "km/h"]],
  [METRE_A_SECOND, "метри в секунда", ["м/с", "м/сек"]],
  [KILOWATT, "киловати", ["кВт", "kW"]],
  [KILOWATT_HOUR, "киловатчаса", ["кВтч", "kWh"]],
];

const UNIT_OF = new Map(UNITS.flatMap(([unit, , written]) => written.map((sign) => [sign, unit])));
const ALONE = new Map(
  UNITS.flatMap(([[one], several, written]) =>
    several === undefined ? [] : written.map((sign) => [sign, { one, several }] as const),
  ),
);

const STOTINKA: Unit = ["стотинка", "стотинки", "f"];
const CENT: Unit = ["цент", "цента", "m"];
const SMALL_MONEY: Readonly<Record<string, Unit>> = {
  "лв.": STOTINKA,
  лв: STOTINKA,
  "€": CENT,
  евро: CENT,
  $: CENT,
};

const inPattern = (sign: string): string => sign.replace(/[.$/]/g, String.raw`\$&`);
/** The longest first, or "м" would be found in "мм". */
const anyOf = (signs: Iterable<string>): string =>
  [...signs]
    .toSorted((a, b) => b.length - a.length)
    .map(inPattern)
    .join("|");

const count = (number: number, [one, several, gender]: Unit): string =>
  `${sayNumber(number, gender)} ${number === 1 ? one : several}`;

/** "1.250" is a thousand and more, "0.250" is not. */
export const partsThousands = (whole: string, mark: string, digits: string): boolean =>
  mark === "." && digits.length === 3 && whole.length <= 3 && !whole.startsWith("0");

function sayMoney(written: string, unit: Unit, small: Unit): string | undefined {
  const [, whole = "", cents = ""] = /^(.+)[.,](\d{2})$/.exec(written) ?? [];
  if (cents === "" || cents === "00") return undefined;
  const coins = count(Number(cents), small);
  const amount = readNumber(whole);
  return amount === 0 ? coins : `${count(amount, unit)} и ${coins}`;
}

/** Says a number with its unit: "дванайсет лева и педесет стотинки" for "12,50 лв.". */
function sayAmount(written: string, sign: string): string {
  const unit = UNIT_OF.get(sign);
  if (unit === undefined) return `${written} ${sign}`;
  const small = SMALL_MONEY[sign];
  const money = small && sayMoney(written, unit, small);
  if (money !== undefined) return money;
  const [, whole = "", mark = "", digits = ""] = /^(\d+)([.,])(\d+)$/.exec(written) ?? [];
  if (mark !== "" && partsThousands(whole, mark, digits)) {
    return count(Number(whole + digits), unit);
  }
  if (mark !== "" && /^0+$/.test(digits)) return count(Number(whole), unit);
  const [before = "", behind] = written.split(/[.,]/);
  if (behind === undefined) return count(readNumber(before), unit);
  return `${sayNumber(readNumber(before))} цяло и ${sayFraction(behind)} ${unit[1]}`;
}

const AMOUNT = String.raw`(?:${A_NUMBER})(?:[.,]\d+)?`;
const NOT_INSIDE = `(?<![${IN_WORD}.,])`;
const BEHIND = String.raw`(?=[\s.,;:!?)/]|$)`;

const endOf = (sign: string, after: string): string =>
  sign.endsWith(".") ? stopBefore(after) : "";

/** Numbers with a unit, and units alone. */
export const UNIT_RULES: readonly Rule[] = [
  {
    find: pattern(String.raw`${NOT_INSIDE}(${AMOUNT})\s?(${anyOf(UNIT_OF.keys())})${BEHIND}`),
    say: ({ parts: [number = "", sign = ""], after }) =>
      sayAmount(number, sign) + endOf(sign, after),
  },
  {
    find: pattern(String.raw`${NOT_INSIDE}(€|\$)\s?(${AMOUNT})`),
    say: ({ parts: [sign = "", number = ""] }) => sayAmount(number, sign),
  },
  {
    find: pattern(String.raw`(?:(/)\s?|${NOT_INSIDE})(${anyOf(ALONE.keys())})${BEHIND}`),
    say: ({ whole, parts: [slash, sign = ""], before, after }: Found): string => {
      const unit = ALONE.get(sign);
      if (unit === undefined) return whole;
      const end = endOf(sign, after);
      if (slash !== "") return ` на ${unit.one}${end}`;
      return (/(?:^|\s)[НнЗз]а\s+$/u.test(before) ? unit.one : unit.several) + end;
    },
  },
];
