// Reads a text without any marks. How it is written shows only in its lines: whether one is a whole paragraph, or was broken where the
// page of a typewriter ended.
import {
  type Content,
  dropListedTitles,
  guessHeading,
  joinLines,
  write,
  type WrittenText,
} from "@app/engines/books";
import { readMarks } from "./inline-marks.ts";
import { PLAIN_STYLES } from "./plain-styles.ts";

/** A line of this many characters or more was not broken by hand. */
const LONG_LINE = 100;
/** Lines this short, several one under the other, are verses, or an address, and stay lines. */
const VERSE = 50;

/** Reads a plain text. */
export function readLines(text: string): WrittenText {
  const groups = groupLines(text.replaceAll("\f", "\n\n").split("\n"));
  const blocks = dropListedTitles(groups.map((lines) => writeGroup(lines)));
  const title = GUTENBERG_TITLE.exec(text.slice(0, HEAD))?.[1] ?? "";
  const author = GUTENBERG_AUTHOR.exec(text.slice(0, HEAD))?.[1];
  const authors = author === undefined ? [] : [author];
  return { format: "txt", title, authors, blocks, styles: [PLAIN_STYLES] };
}

/** Project Gutenberg writes these lines in front of each of its texts. No other text says who it is in one way. */
const GUTENBERG_TITLE = /Project Gutenberg[^]*?^Title: (.+)$/m;
const GUTENBERG_AUTHOR = /Project Gutenberg[^]*?^Author: (.+)$/m;
/** So far its lines can be. */
const HEAD = 3000;

/** Puts the lines of each paragraph together. */
function groupLines(lines: readonly string[]): readonly (readonly string[])[] {
  const written = lines.filter((line) => line.trim() !== "");
  const share = (kind: (line: string) => boolean): number =>
    written.filter(kind).length / Math.max(1, written.length);
  const isIndented = (line: string): boolean => /^(?:\t| {2,})\S/.test(line);
  const gaps = lines.filter((line, index) => line.trim() === "" && lines[index - 1]?.trim() !== "");
  // Broken lines nearly all end at one width, and a paragraph has several of them.
  const isBroken =
    share((line) => line.length >= LONG_LINE) < 0.02 && written.length > gaps.length * 1.5;
  const indented = share(isIndented);
  const hasIndents = indented > 0.05 && indented < 0.7;
  const groups: string[][] = [];
  let open: string[] | undefined;
  for (const line of lines) {
    // Where the line before stands further in too, both are a verse or a quotation, and no paragraph begins.
    const begins = hasIndents && isIndented(line) && !isIndented(open?.at(-1) ?? "");
    if (line.trim() === "") open = undefined;
    else if (open === undefined || !isBroken || begins) groups.push((open = [line]));
    else open.push(line);
  }
  return groups;
}

function writeGroup(lines: readonly string[]): Content[number] {
  const tidy = lines.map((line) => line.trim().replaceAll(/\s+/g, " "));
  const [first = "", second] = tidy;
  // A title stands alone, or with the name of the chapter under its number.
  const heading = tidy.length > 2 ? undefined : guessHeading(first);
  if (heading !== undefined) {
    return write(
      heading,
      undefined,
      joinLines(second === undefined ? [[first]] : tidy.map((line) => [line])),
    );
  }
  if (/^(?:[*·•#~=_—–-]\s*){1,}$/u.test(tidy.join(""))) return write("p", "break", ["* * *"]);
  const areVerses = tidy.length > 1 && tidy.every((line) => line.length <= VERSE);
  const inside = areVerses ? joinLines(tidy.map(readMarks)) : readMarks(tidy.join(" "));
  return write("p", areVerses ? "verses" : undefined, inside);
}
