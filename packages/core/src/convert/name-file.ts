// The name of the new file.
import { type Target, TARGET_FORMATS } from "./targets.ts";

/** What no system takes in the name of a file, and what turns the direction of a text. */
// eslint-disable-next-line no-control-regex -- because a title can hold them
const FORBIDDEN = /[\0-\x1f\x7f/\\:*?"<>|\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g;
/** Systems count bytes, at most 255, and a Cyrillic letter has two. The ending and " (12)" still have to fit. */
const LONGEST = 90;

const tidy = (text: string): string =>
  text
    .replaceAll(FORBIDDEN, " ")
    .replaceAll(/\s+/g, " ")
    .replace(/^[\s.]+/, "")
    .replace(/[\s.]+$/, "");

/** Cuts at the end of a word where there is one near. */
function shorten(text: string): string {
  const letters = Array.from(text);
  if (letters.length <= LONGEST) return text;
  const cut = letters.slice(0, LONGEST).join("");
  const gap = cut.lastIndexOf(" ");
  return gap > LONGEST / 2 ? cut.slice(0, gap) : cut;
}

/** What the name is made of. */
export interface NamedBook {
  readonly title: string;
  readonly authors: readonly string[];
  /** Stands behind the title, such as the name of the screen. A device keeps the old cover of a book as long as its name is the same. */
  readonly mark?: string | undefined;
}

/** Names a file, such as "Walden - Henry David Thoreau (Kobo).kepub.epub". A book without a title is "book". */
export function nameFile({ title, authors, mark }: NamedBook, target: Target): string {
  const [author] = authors;
  const named = [tidy(title), tidy(author ?? "")].filter((part) => part !== "").join(" - ");
  const behind = mark === undefined || mark === "" ? "" : ` (${tidy(mark)})`;
  return `${shorten(named) || "book"}${behind}${TARGET_FORMATS[target].ending}`;
}

/**
 * Names the file of one chapter, such as "07 - The Pond.mp3". Old players go by the name alone, so every number has as many digits
 * as the last one.
 *
 * @param number - From 1.
 */
export function nameChapter(
  title: string,
  {
    number,
    count,
    ending,
  }: { readonly number: number; readonly count: number; readonly ending: string },
): string {
  const digits = Math.max(2, String(count).length);
  const named = [String(number).padStart(digits, "0"), shorten(tidy(title))];
  return `${named.filter((part) => part !== "").join(" - ")}${ending}`;
}
