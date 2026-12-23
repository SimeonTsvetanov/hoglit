// From any text that a file holds to one line that a screen can show. Files are made by many programs and by hand: a name
// can hold line breaks, HTML that was never taken out, or characters that turn the rest of the screen round.

/** The longest text to show. Longer than any real title we know: the full one of "Robinson Crusoe" has about 400 characters. */
export const MOST_CHARACTERS = 500;

/**
 * How much of a text is looked at, so that a file cannot keep the app busy with megabytes. It is twenty times what is
 * shown, because HTML can take ten characters for one letter, and a tag can hold a long style.
 */
const MOST_CHARACTERS_READ = 10_000;

/**
 * How much of what is left goes to `normalize`. Its time grows with the square of the number of accents in a row:
 * 200,000 of them take 23 seconds (Node 22, 2026-12-23), so a hostile title could stop the app. A book can have a
 * hundred such authors: with this limit they take a quarter of a second together. It is more than four times what is
 * shown, because up to four characters become one, and a text that was cut here must still be long enough to end
 * with "…".
 */
const MOST_CHARACTERS_COMPOSED = 2_500;

/**
 * The names with which HTML writes a character: the five of XML, and those that programs put into titles. Any other one
 * stays as it is.
 */
const ENTITIES: ReadonlyMap<string, string> = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["nbsp", " "],
  ["ndash", "–"],
  ["mdash", "—"],
  ["hellip", "…"],
  ["lsquo", "‘"],
  ["rsquo", "’"],
  ["bdquo", "„"],
  ["ldquo", "“"],
  ["rdquo", "”"],
  ["laquo", "«"],
  ["raquo", "»"],
]);

/**
 * What HTML makes of the numbers 128 to 159. For Unicode they are control characters, but old programs write the signs of
 * Windows-1252 with them: `&#146;` is "’". The five without a sign stay control characters.
 */
const WINDOWS_SIGNS = "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ";
const FIRST_WINDOWS_SIGN = 128;

const ENTITY = /&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|([a-z]+));/g;

/**
 * The tags that stand inside a line, and those that begin a new one. Only known names: "<Untitled>" is a title. What is
 * left does no harm, because a screen shows it as text and never as HTML.
 */
const TAG_IN_LINE =
  /<\/?(?:a|b|big|cite|em|font|i|q|s|small|span|strong|sub|sup|u)(?=[\s/>])[^<>]*>/gi;
const TAG_OF_BLOCK = /<\/?(?:br|div|h[1-6]|hr|li|ol|p|ul)(?=[\s/>])[^<>]*>/gi;

/**
 * Characters without a picture, among them all that change the direction of writing, and halves of a character. Three
 * stay, because they change how their neighbours look: the two joiners, in Persian and in emoji, and the variation
 * selectors, which choose between the plain and the coloured form of a sign such as "❤".
 */
const INVISIBLE =
  /[[\p{Default_Ignorable_Code_Point}\p{Cs}]--[\u200c\u200d\p{Variation_Selector}]]/gv;

/** Spaces of every width, line breaks and control characters. */
const GAP = /[\p{Z}\p{Cc}]+/gu;

/** One character that a reader can see. An accent alone is none, nor is U+2800, the sign of braille without a dot. */
const VISIBLE = /[^\u2800\p{Default_Ignorable_Code_Point}\p{Z}\p{C}\p{M}]/u;

const LAST_CODE_POINT = 0x10ffff;

function decodeEntities(text: string): string {
  return text.replace(ENTITY, (written: string, decimal?: string, hex?: string, name?: string) => {
    if (name !== undefined) return ENTITIES.get(name) ?? written;
    const code = decimal === undefined ? Number.parseInt(hex ?? "", 16) : Number(decimal);
    if (code > LAST_CODE_POINT) return written;
    return WINDOWS_SIGNS[code - FIRST_WINDOWS_SIGN] ?? String.fromCodePoint(code);
  });
}

/** Cuts a text that is too long at a space, or inside its last word when that word fills half of it. */
function cutToLength(text: string): string {
  if (text.length <= MOST_CHARACTERS) return text;
  const start = text.slice(0, MOST_CHARACTERS - 1);
  const space = start.lastIndexOf(" ");
  return space > MOST_CHARACTERS / 2 ? start.slice(0, space) : start.replace(/\p{Cs}$/u, "");
}

/**
 * Makes a text fit to be shown: one line, at most 500 characters, without HTML and without what cannot be seen.
 *
 * It repairs only how the text is written and guesses nothing about what it means: "Tolstoy, Leo" stays so.
 *
 * @returns `undefined` when there is nothing left to see.
 */
export function cleanText(raw: string): string | undefined {
  const text = decodeEntities(raw.slice(0, MOST_CHARACTERS_READ))
    .replace(TAG_IN_LINE, "")
    .replace(TAG_OF_BLOCK, " ")
    .replace(INVISIBLE, "")
    .replace(GAP, " ")
    .trim()
    .slice(0, MOST_CHARACTERS_COMPOSED)
    // because a Mac writes "й" in a file name as "и" and a mark, and the same title should be the same text
    .normalize("NFC");
  const kept = cutToLength(text);
  // Asked before the points are added, because they alone would make any text visible.
  if (!VISIBLE.test(kept)) return undefined;
  return kept.length < text.length ? `${kept}…` : kept;
}
