// How deep the brackets of a style sheet stand in each other. A small sheet can stop the whole app with nothing but depth:
// 60 KB of `p{p{p{…` kill the tab, and 30 times `color-mix(` hold it for longer than anybody waits. So we count before the
// browser reads.

/**
 * More than a real style sheet has. Each further `color-mix(` inside another doubles the time that Chromium 158 needs: a
 * whole megabyte of them takes a second with 10 levels, and 25 seconds with 15. It dies of 5,000 rules in each other.
 */
const DEEPEST = 10;

/** Each opening bracket, and the one that closes it. */
const CLOSING: ReadonlyMap<string, string> = new Map([
  ["{", "}"],
  ["(", ")"],
  ["[", "]"],
]);

/** A letter of a name. A browser reads the sign NUL as one too. */
const LETTER = /[\w\0\u0080-\uffff-]/.source;
/** A sign written with a backslash belongs to the name as well. After a number, `\72 `, so does one space. */
const ESCAPED = /\\(?:[\da-f]{1,6}[ \t\n]?|[^\n])/.source;
/** The same in quotes. There a line may end after a backslash, and after its number too: the text goes on in the next one. */
const ESCAPED_IN_QUOTES = /\\(?:[\da-f]{1,6}\n?|.)/.source;

/** What has to be looked at in a style sheet, in this order: the first that fits is taken. */
const PARTS = new RegExp(
  [
    // In these a bracket is only a sign: a comment, a text in quotes, an address without quotes. Letters are taken in one
    // run, because the browser remembers each round of a group, and a font inside a sheet has millions of letters.
    /\/\*.*?(?:\*\/|$)/.source,
    `"[^"\\\\\\n]*(?:${ESCAPED_IN_QUOTES}[^"\\\\\\n]*)*"?`,
    `'[^'\\\\\\n]*(?:${ESCAPED_IN_QUOTES}[^'\\\\\\n]*)*'?`,
    /url\((?![ \t\n]*["'])[^\\)]*(?:\\.[^\\)]*)*\)?/.source,
    // Means nothing, but its hyphens would else be taken for the beginning of a name.
    /<!--/.source,
    // A name is taken whole, so that the `url(` above is never the end of a longer one.
    `(?<name>[#@]?(?:${LETTER}|${ESCAPED})${LETTER}*(?:${ESCAPED}${LETTER}*)*)(?<call>\\(?)`,
    /(?<bracket>[{}()[\]])/.source,
  ].join("|"),
  "gis",
);

/** In the name of a function it can hide `url`, as in `u\72l(`, and for signs outside ASCII the standard has changed. */
const DOUBTFUL_SIGN = /[^\w#@-]/;

/**
 * Tells whether the brackets of a style sheet, or of a single style, stand too deep in each other for a browser, or whether
 * that cannot be told.
 *
 * It counts as the browser does. A bracket in a comment closes nothing, or a book could hide with it how deep it goes.
 */
export function isNestedTooDeep(styles: string): boolean {
  const awaited: string[] = [];
  // A browser, too, makes one kind of line end out of all of them first.
  for (const { groups = {} } of styles.replaceAll(/\r\n?|\f/g, "\n").matchAll(PARTS)) {
    const { name = "", call = "", bracket = call } = groups;
    if (call !== "" && DOUBTFUL_SIGN.test(name)) return true;
    const closing = CLOSING.get(bracket);
    if (closing !== undefined) awaited.push(closing);
    else if (bracket === awaited.at(-1)) awaited.pop();
    if (awaited.length > DEEPEST) return true;
  }
  return false;
}
