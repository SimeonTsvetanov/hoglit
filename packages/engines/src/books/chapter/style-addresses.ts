// Takes every address out of a style sheet, so that a book asks no other computer for a picture or a font. The sheet is read
// part by part, in the way of the standard (CSS Syntax Level 3), because a search for "url(" is easily deceived: `u\72l(`
// is the same, and in a comment or in quotes it is none.

/**
 * A character that a "\" marks, or writes by its number. The gap behind a number belongs to it, also a line break, which would
 * else end a text in quotes.
 */
export const ESCAPED = /\\(?:[\da-fA-F]{1,6}[\t\n\f ]?|[^])/;
const COMMENT = /\/\*[^]*?(?:\*\/|$)/;
/**
 * Where a part of a style sheet begins, as far as it matters here: a comment, a text in quotes, a name, and the two marks that
 * hid a sheet from the first browsers. Their "--" would else belong to the name behind it.
 */
const BEGINNING = new RegExp(
  String.raw`${COMMENT.source}|<!--|-->|["'@]|[-\w\u0080-\uffff]|\\[^\n\f]`,
  "g",
);

/**
 * Creates the search for the end of a part: the first character of its kind that no "\" marks, or the end of the sheet. It is no
 * pattern for the whole part, because one with a choice at each character runs out of memory in a font of ten million.
 */
function createEndSearch(end: string): (css: string, from: number) => number {
  const search = new RegExp(`(${end})|${ESCAPED.source}`, "g");
  return (css, from) => {
    search.lastIndex = from;
    let found = search.exec(css);
    while (found !== null && found[1] === undefined) found = search.exec(css);
    return found?.index ?? css.length;
  };
}

const findDoubleQuote = createEndSearch(String.raw`["\n\f]`);
const findSingleQuote = createEndSearch(String.raw`['\n\f]`);
const findBracket = createEndSearch(String.raw`\)`);
/** In a name a "\" marks no line break. */
const findNameEnd = createEndSearch(String.raw`\\[\n\f]|[^-\w\u0080-\uffff\\]`);

/**
 * Finds the end of a text in quotes: its own quote, or the line break that ends it without one.
 *
 * @param from - Where its first quote stands.
 * @returns The place of that character, or the length of the sheet when nothing ends the text.
 */
export function findQuoteEnd(css: string, from: number): number {
  return (css[from] === '"' ? findDoubleQuote : findSingleQuote)(css, from + 1);
}

/** A character of a name written by its number, `\72 `, or only marked as one: `\-`. */
const ESCAPE = /\\(?:([\da-f]{1,6})[\t\n\f ]?|([^]))/gi;
/** The functions that take an address, some of them as a plain text in quotes. */
const TAKES_ADDRESS = /^(?:url|src|image|(?:-webkit-)?image-set)\($/;
/** The rules that bring other sheets, name a language of XML by an address, or tell the encoding of the file. */
const RULE_LEFT_OUT = /^@(?:import|namespace|charset)$/;

/** A style sheet without an address. */
export interface FreedSheet {
  readonly css: string;
  /** The sheets that it asked for, which count before its own rules. */
  readonly imports: readonly SheetImport[];
}

/** An `@import` of a style sheet. */
export interface SheetImport {
  readonly address: string;
  /** For which screens it is meant, such as "print". Empty for all. */
  readonly media: string;
}

/**
 * Leaves the addresses out of a style sheet, and says which other sheets it wanted.
 *
 * @returns A sheet with `none` in the place of each address: a picture behind the text falls away, and a letter comes from the
 * next font that the rule names.
 */
export function freeOfAddresses(sheet: string): FreedSheet {
  const css = sheet.replace(/\r\n?/g, "\n"); // because "\r" also ends a line, and with it a text in quotes
  const written: string[] = [];
  const imports: SheetImport[] = [];
  const beginnings = new RegExp(BEGINNING);
  let place = 0;
  for (let found = beginnings.exec(css); found !== null; found = beginnings.exec(css)) {
    written.push(css.slice(place, found.index));
    place = findPartEnd(css, found.index, found[0]);
    const part = css.slice(found.index, place);
    const name = decodeName(part);
    // Whatever goes leaves a gap: "u" and "rl(" on both sides of it would else become one name.
    if (part.startsWith("/*")) {
      written.push(" ");
    } else if (RULE_LEFT_OUT.test(name)) {
      written.push(" ");
      const from = place;
      place = findEnd(css, from, ";");
      if (name === "@import") imports.push(...readImport(css.slice(from, place)));
    } else if (TAKES_ADDRESS.test(name)) {
      place = findBareEnd(name, css, place) ?? findEnd(css, place, ")");
      written.push("none");
    } else {
      written.push(part);
    }
    beginnings.lastIndex = place;
  }
  written.push(css.slice(place));
  return { css: written.join(""), imports };
}

/** Returns where a part ends, behind its last character. A name has its bracket with it. */
function findPartEnd(css: string, from: number, beginning: string): number {
  if (beginning === '"' || beginning === "'") return findQuoteEnd(css, from) + 1;
  if (/^(?:\/\*|<!--|-->)/.test(beginning)) return from + beginning.length;
  const end = findNameEnd(css, beginning === "@" ? from + 1 : from);
  return css[end] === "(" ? end + 1 : end;
}

/** More than the longest name that matters here takes, "-webkit-image-set(", with eight characters for each letter of it. */
const MOST_OF_NAME = 200;

function decodeName(part: string): string {
  const name = part
    .slice(0, MOST_OF_NAME)
    .replace(ESCAPE, (_, hex?: string, marked?: string) =>
      hex === undefined ? (marked ?? "") : String.fromCharCode(Number.parseInt(hex, 16)),
    );
  return name.toLowerCase();
}

/** Such an address is read as every text in quotes, and may have a bracket in it. */
const IN_QUOTES = /[\t\n\f ]*["']/y;

/** Returns where an address without quotes ends: at the first bracket, whatever characters stand in it, as in `url(it's.png)`. */
function findBareEnd(name: string, css: string, from: number): number | undefined {
  IN_QUOTES.lastIndex = from;
  return name !== "url(" || IN_QUOTES.test(css) ? undefined : findBracket(css, from) + 1;
}

/** What matters on the way to the end of a rule or a function. An end in a comment, or behind a "\", is none. */
const STEP = new RegExp(`${COMMENT.source}|${ESCAPED.source}|["'();]`, "g");

/** Returns where a rule or a function ends, behind its last character, or the end of the sheet when nobody ends it. */
function findEnd(css: string, from: number, last: ";" | ")"): number {
  const steps = new RegExp(STEP);
  steps.lastIndex = from;
  let depth = 0;
  for (let step = steps.exec(css); step !== null; step = steps.exec(css)) {
    const [mark] = step;
    if (mark === last && depth === 0) return steps.lastIndex;
    if (mark === "(") depth += 1;
    if (mark === ")") depth -= 1;
    if (mark === '"' || mark === "'") steps.lastIndex = findQuoteEnd(css, step.index) + 1;
  }
  return css.length;
}

/** What stands behind `@import`: an address, in quotes or not, and for which screens the sheet is. */
const IMPORT = /^\s*(?:url\(\s*)?(?:"([^"]*)"|'([^']*)'|([^\s"')]+))\s*\)?([^;]*)/i;

function readImport(rule: string): readonly SheetImport[] {
  const [, double, single, bare, media = ""] = IMPORT.exec(rule) ?? [];
  const address = double ?? single ?? bare;
  return address === undefined ? [] : [{ address, media: media.trim() }];
}
