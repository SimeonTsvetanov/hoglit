// Dates, years and hours.
import { type Gender, sayDecade, sayNumber, sayPlace } from "./numbers.ts";
import { EDGE, IN_WORD, pattern, type Rule, stopBefore } from "./rules.ts";
import { readRoman } from "./roman.ts";

const MONTHS =
  "януари февруари март април май юни юли август септември октомври ноември декември".split(" ");
const YEAR = String.raw`(1\d{3}|20\d{2})`;
const TO = String.raw`(\s*(?:-|–|—|и|или|до)\s*)`;
const YEAR_SIGN = String.raw`(?:\s?(?:г\.|год\.))?`;

const sayYear = (year: string): string => sayPlace(Number(year), "f");
const sayDay = (day: string): string => sayPlace(Number(day));

function sayDate(day: string, month: number, year: string): string {
  const date = `${sayDay(day)} ${MONTHS[month - 1] ?? ""}`;
  return year === "" ? date : `${date} ${sayYear(year)} година`;
}

const isMonth = (month: number): boolean => month >= 1 && month <= 12;

/** "3.3.2025 г.", "3.III.2025", "3 март 2025". */
const WHOLE_DATES: readonly Rule[] = [
  {
    find: pattern(String.raw`${EDGE}(\d{1,2})\.(\d{1,2})\.(\d{4})${YEAR_SIGN}`),
    say: ({ whole, parts: [day = "", month = "", year = ""] }) =>
      isMonth(Number(month)) ? sayDate(day, Number(month), year) : whole,
  },
  {
    // A Cyrillic "Х" stands there as often as a Latin one.
    find: pattern(String.raw`${EDGE}(\d{1,2})\.([IVXХ]{1,4})\.(\d{4})${YEAR_SIGN}`),
    say: ({ whole, parts: [day = "", written = "", year = ""] }) => {
      const month = readRoman(written.replaceAll("Х", "X"));
      return month !== undefined && isMonth(month) ? sayDate(day, month, year) : whole;
    },
  },
  {
    find: pattern(
      String.raw`${EDGE}(\d{1,2})\s+(${MONTHS.join("|")})(?:\s+(\d{4})(?:\s?(?:г\.|година))?)?`,
    ),
    say: ({ parts: [day = "", month = "", year = ""] }) =>
      sayDate(day, MONTHS.indexOf(month) + 1, year),
  },
];

const COUNTED = "%|души|човека|души|километра|метра|лв|лева|евро|долара|години|часа|дни|пъти";

const YEARS: readonly Rule[] = [
  {
    find: pattern(String.raw`${EDGE}${YEAR}${TO}${YEAR}\s?(?:г\.|год\.)`, "i"),
    say: ({ parts: [from = "", to = "", until = ""] }) =>
      `${sayYear(from)}${to}${sayYear(until)} година`,
  },
  {
    find: pattern(String.raw`${EDGE}(годин(?:и|ите)\s+)${YEAR}${TO}${YEAR}${EDGE}`, "i"),
    say: ({ parts: [word = "", from = "", to = "", until = ""] }) =>
      word + sayYear(from) + to + sayYear(until),
  },
  {
    find: pattern(String.raw`${EDGE}(\d{3,4})\s?г\.`),
    say: ({ parts: [year = ""] }) => `${sayYear(year)} година`,
  },
  {
    find: pattern(String.raw`${EDGE}(\d{3,4})(\s+година)`),
    say: ({ parts: [year = "", word = ""] }) => sayYear(year) + word,
  },
  {
    find: pattern(String.raw`${EDGE}(годин(?:а|ата|и|ите)\s+)(\d{3,4})${EDGE}`, "i"),
    say: ({ parts: [word = "", year = ""] }) => word + sayYear(year),
  },
  {
    find: pattern(
      String.raw`${EDGE}((?:през|в|във|от|до|след|преди|около|към|между)\s+)${YEAR}(?=\s*(?:[.,;:!?)\]»“”—–]|$))`,
      "i",
    ),
    say: ({ parts: [word = "", year = ""] }) => word + sayYear(year),
  },
  {
    find: pattern(String.raw`${EDGE}(през\s+)${YEAR}${EDGE}(?!-)(?!\s*(?:${COUNTED}))`, "i"),
    say: ({ parts: [word = "", year = ""] }) => word + sayYear(year),
  },
  {
    find: pattern(String.raw`${EDGE}(\d{2,4})-те${EDGE}`),
    say: ({ parts: [decade = ""] }) => `${sayDecade(Number(decade))}те`,
  },
];

const sayMinutes = (minutes: number): string => (minutes === 1 ? "минута" : "минути");

/** Says an hour. `isNamed`: with "часа" and "минути". */
function sayHour(hour: number, minutes: number, isNamed: boolean): string {
  const said = isNamed ? `${sayNumber(hour, "m")} часа` : sayNumber(hour, "m");
  if (minutes === 0) return said;
  return `${said} и ${sayNumber(minutes, "f")}${isNamed ? ` ${sayMinutes(minutes)}` : ""}`;
}

const HOURS: readonly Rule[] = [
  {
    find: pattern(String.raw`${EDGE}(\d{1,2}):(\d{2})(\s?ч\.)?`),
    say: ({ parts: [hour, minutes, sign], after }) => {
      const isNamed = sign !== "";
      return sayHour(Number(hour), Number(minutes), isNamed) + (isNamed ? stopBefore(after) : "");
    },
  },
  {
    find: pattern(
      String.raw`(?<![${IN_WORD}.,])(\d{1,2})[.,](\d{2})(\s?ч\.|\s+час(?:а|ът)${EDGE})`,
    ),
    say: ({ whole, parts: [hour, minutes, tail = ""], after }) => {
      if (Number(hour) > 24 || Number(minutes) > 59) return whole;
      const isNamed = tail.endsWith("ч.");
      return sayHour(Number(hour), Number(minutes), isNamed) + (isNamed ? stopBefore(after) : tail);
    },
  },
];

const GENDER_OF_ENDING: Readonly<Record<string, Gender>> = {
  ра: "f",
  та: "f",
  ва: "f",
  ма: "f",
  а: "f",
  на: "f",
  во: "n",
  то: "n",
  мо: "n",
  ро: "n",
  о: "n",
  но: "n",
  ни: "pl",
  ния: "pl",
  ният: "pl",
};

function articleOf(ending: string): string {
  if (/^(?:ния|ия|я)$/.test(ending)) return "я";
  return /^(?:ният|ият|ят)$/.test(ending) ? "ят" : "";
}

/** "21-ви", "5-та". */
const PLACES: Rule = {
  find: pattern(
    String.raw`${EDGE}(\d+)-(ният|ния|ти|ви|ри|ми|ия|ият|я|ят|ра|та|ва|ма|во|то|мо|ро|ен|на|но|ни|и|а|о)${EDGE}`,
  ),
  say: ({ parts: [number = "", ending = ""] }) =>
    sayPlace(Number(number), GENDER_OF_ENDING[ending] ?? "m") + articleOf(ending),
};

/** Everything that tells when, and which one. Whole dates come first: the others would take their numbers. */
export const DATE_RULES: readonly Rule[] = [...WHOLE_DATES, ...YEARS, ...HOURS, PLACES];

/** A date without its year, "на 3.4.", which is no number with a fraction. */
export const isShortDate = (
  whole: string,
  digits: string,
  before: string,
  after: string,
): boolean =>
  whole.length <= 2 &&
  digits.length <= 2 &&
  Number(whole) >= 1 &&
  Number(whole) <= 31 &&
  isMonth(Number(digits)) &&
  after.startsWith(".") &&
  /(?:^|\s)на\s+$/iu.test(before);
