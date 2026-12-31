// Numbers in words: "двайсет и четири", "двайсет и четвърти".

/** Which form a number takes: with a man, a woman, a child, or with several. */
export type Gender = "m" | "f" | "n" | "pl";

const FROM_THREE = ["три", "четири", "пет", "шест", "седем", "осем", "девет"] as const;
const ONES: Readonly<Record<Gender, readonly string[]>> = {
  m: ["нула", "един", "два", ...FROM_THREE],
  f: ["нула", "една", "две", ...FROM_THREE],
  n: ["нула", "едно", "две", ...FROM_THREE],
  pl: ["нула", "едно", "две", ...FROM_THREE],
};
const TEENS =
  "десет единайсет дванайсет тринайсет четиринайсет петнайсет шестнайсет седемнайсет осемнайсет деветнайсет".split(
    " ",
  );
const TENS = [
  "",
  "",
  ..."двайсет трийсет четирсет педесет шейсет седемдесет осемдесет деведесет".split(" "),
];
const HUNDREDS = [
  "",
  "сто",
  "двеста",
  "триста",
  "четри стотин",
  "пет стотин",
  "шест стотин",
  "седем стотин",
  "осем стотин",
  "девет стотин",
];

/** From here on the digits are read. */
const TOO_LARGE = 1e15;

const LARGE = [
  { size: 1e12, one: "един трилион", many: "трилиона", gender: "m" },
  { size: 1e9, one: "един милиард", many: "милиарда", gender: "m" },
  { size: 1e6, one: "един милион", many: "милиона", gender: "m" },
  { size: 1e3, one: "хиляда", many: "хиляди", gender: "f" },
] as const;

/** "и" stands before the last word. */
export function joinWithAnd(words: readonly string[]): string {
  const said = words.filter((word) => word !== "");
  const last = said.at(-1);
  return said.length > 1 ? `${said.slice(0, -1).join(" ")} и ${last ?? ""}` : (last ?? "");
}

/** Reads a row of digits one by one. */
export const readDigits = (digits: string): string =>
  Array.from(digits)
    .filter((digit) => /[0-9]/.test(digit))
    .map((digit) => ONES.n[Number(digit)] ?? "")
    .join(" ");

function belowThousand(number: number, gender: Gender): readonly string[] {
  const rest = number % 100;
  const [tens, ones] = [Math.floor(rest / 10), rest % 10];
  const hundreds = HUNDREDS[Math.floor(number / 100)] ?? "";
  const small =
    tens === 1
      ? [TEENS[ones] ?? ""]
      : [TENS[tens] ?? "", ones > 0 ? (ONES[gender][ones] ?? "") : ""];
  return [hundreds, ...small].filter((word) => word !== "");
}

/** Says how many: "двайсет и четири". */
export function sayNumber(number: number, gender: Gender = "n"): string {
  if (number === 0) return "нула";
  if (number >= TOO_LARGE) return readDigits(BigInt(number).toString());
  let rest = number;
  const groups: string[] = [];
  for (const { size, one, many, gender: own } of LARGE) {
    const count = Math.floor(rest / size);
    rest %= size;
    if (count === 1) groups.push(one);
    if (count > 1) groups.push(`${joinWithAnd(belowThousand(count, own))} ${many}`);
  }
  const low = belowThousand(rest, gender);
  if (low.length === 0 && groups.length > 1 && groups.at(-1)?.includes(" и ")) {
    return groups.join(" ");
  }
  if (groups.length > 0 && low.length > 1) return [...groups, joinWithAnd(low)].join(" ");
  return joinWithAnd([...groups, ...low]);
}

const PLACES = ["", "първ", "втор", "трет", "четвърт", "пет", "шест", "седм", "осм", "девет"];
const PLACE_TEENS =
  "десет единайст дванайст тринайст четиринайст петнайст шестнайст седемнайст осемнайст деветнайст".split(
    " ",
  );
const PLACE_TENS = [
  "",
  "",
  ..."двайсет трийсет четиридесет петдесет шейсет седемдесет осемдесет деветдесет".split(" "),
];
const PLACE_HUNDREDS = [
  "",
  ..."стот двестот тристот четиристот петстот шестстот седемстот осемстот деветстот".split(" "),
];
const ENDINGS: Readonly<Record<Gender, string>> = { m: "и", f: "а", n: "о", pl: "и" };
const HUNDRED_ENDINGS: Readonly<Record<Gender, string>> = { m: "ен", f: "на", n: "но", pl: "ни" };

/** Says which one: "двайсет и четвърти". */
export function sayPlace(number: number, gender: Gender = "m"): string {
  if (number <= 0 || number > 9999) return sayNumber(number);
  const thousands = Math.floor(number / 1000);
  const hundreds = Math.floor((number % 1000) / 100);
  const rest = number % 100;
  const count = ONES.f[thousands] ?? "";
  if (number % 1000 === 0) return `${thousands === 1 ? "" : count}хиляд${HUNDRED_ENDINGS[gender]}`;
  const head = thousands === 0 ? "" : thousandsBefore(thousands, count);
  if (rest === 0) {
    return joinWithAnd([head, `${PLACE_HUNDREDS[hundreds] ?? ""}${HUNDRED_ENDINGS[gender]}`]);
  }
  return joinWithAnd([head, HUNDREDS[hundreds] ?? "", ...smallPlace(rest, gender)]);
}

const thousandsBefore = (thousands: number, count: string): string =>
  thousands === 1 ? "хиляда" : `${count} хиляди`;

function smallPlace(rest: number, gender: Gender): readonly string[] {
  const [tens, ones] = [Math.floor(rest / 10), rest % 10];
  const ending = ENDINGS[gender];
  if (tens === 1) return [`${PLACE_TEENS[ones] ?? ""}${ending}`];
  if (ones === 0) return [`${PLACE_TENS[tens] ?? ""}${ending}`];
  return [TENS[tens] ?? "", `${PLACES[ones] ?? ""}${ending}`];
}

const LONG_TENS = [
  ["четирсет", "четиридесет"],
  ["педесет", "петдесет"],
  ["деведесет", "деветдесет"],
] as const;

/** Says a number to which "те" can be added: "осемдесет" for "80-те". */
export function sayDecade(number: number): string {
  const said = sayNumber(number);
  if (said.endsWith(" стотин")) {
    const words = said.split(" ").slice(0, -1);
    const count = words.pop() ?? "";
    return [...words, `${count === "четри" ? "четири" : count}стотин`].join(" ");
  }
  const long = LONG_TENS.find(([short]) => said.endsWith(short));
  return long === undefined ? said : said.slice(0, -long[0].length) + long[1];
}

/** Reads the digits behind the comma: each nought by itself, then the rest as a number. */
export function sayFraction(digits: string): string {
  const rest = digits.replace(/^0+/, "");
  const noughts = Array.from({ length: digits.length - rest.length }, () => "нула");
  return [...noughts, ...(rest === "" ? [] : [sayNumber(Number(rest))])].join(" ");
}

/** The number in "1 250": a space may part its thousands. */
export const readNumber = (written: string): number => Number(written.replace(/[ \u00a0]/g, ""));

/** Where a pattern looks for a whole number. */
export const A_NUMBER = String.raw`\d{1,3}(?:[ \u00a0]\d{3})+|\d+`;
