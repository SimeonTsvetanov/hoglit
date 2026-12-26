// Reads a text without any marks. How it is written shows only in its lines: whether one is a whole paragraph, or was broken where the
// page of a typewriter ended.
import { readMarks } from "./inline-marks.ts";
import { type Content, joinLines, write, type WrittenText } from "./written-text.ts";

/** A line of this many characters or more was not broken by hand. */
const LONG_LINE = 100;
/** Lines this short, several one under the other, are verses, or an address, and stay lines. */
const VERSE = 50;
/** A title has no more characters. */
const LONGEST_TITLE = 80;

const NUMBER = String.raw`(?:\d{1,3}|[IVXLC]{1,8})`;
const ORDINAL = String.raw`[\p{L}-]{2,20}`;
/** Words with which a chapter begins, in the languages of the app and with a number in front or behind. */
const CHAPTER = new RegExp(
  String.raw`^(?:(?:chapter|part|book|section|canto|act|глава|част|книга|раздел|действие|песен)\s+(?:${NUMBER}|${ORDINAL})(?:$|[\s.:,—–-])` +
    String.raw`|${ORDINAL}\s+(?:глава|част|книга|действие|песен)(?:$|[\s.:,—–-])` +
    String.raw`|(?:prologue|epilogue|preface|foreword|introduction|afterword|пролог|епилог|предговор|послеслов|увод|въведение|заключение)\.?$)`,
  "iu",
);
/** A line with nothing but the number of a chapter. */
const BARE_NUMBER = new RegExp(String.raw`^${NUMBER}\.?$`, "u");
/** A number and a name in capitals, as in "II. THE RED-HEADED LEAGUE". */
const LOUD = new RegExp(String.raw`^${NUMBER}\. (?=.*\p{Lu}{2})\P{Ll}+$`, "u");
/** The larger parts of a book, with chapters in them. */
const LARGE_PART =
  /^(?:part|book|act|част|книга|действие)\s|^\p{L}{2,20}\s+(?:част|книга|действие)(?:\s|$|[.:])/iu;

/** Reads a plain text. */
export function readLines(text: string): WrittenText {
  const groups = groupLines(text.replaceAll("\f", "\n\n").split("\n"));
  const blocks = dropListedTitles(groups.map((lines) => writeGroup(lines)));
  const title = GUTENBERG_TITLE.exec(text.slice(0, HEAD))?.[1] ?? "";
  const author = GUTENBERG_AUTHOR.exec(text.slice(0, HEAD))?.[1];
  return { format: "txt", title, authors: author === undefined ? [] : [author], blocks };
}

/** Project Gutenberg writes these lines in front of each of its texts. No other text says who it is in one way. */
const GUTENBERG_TITLE = /Project Gutenberg[^]*?^Title: (.+)$/m;
const GUTENBERG_AUTHOR = /Project Gutenberg[^]*?^Author: (.+)$/m;
/** So far its lines can be. */
const HEAD = 3000;

/** Takes the look of a title from those in a list of contents: the next title comes at once, and is no smaller. */
function dropListedTitles(blocks: Content): Content {
  /** The size of the title that comes next, or 7 for a text. */
  let next = 0;
  return blocks
    .toReversed()
    .map((block) => {
      const level = typeof block === "string" ? undefined : /^h(\d)$/.exec(block.name)?.[1];
      if (typeof block !== "string" && level !== undefined && next <= Number(level)) {
        return { ...block, name: "p" };
      }
      next = level === undefined ? 7 : Number(level);
      return block;
    })
    .toReversed();
}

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
  if (isTitle(first, tidy.length)) {
    const level = LARGE_PART.test(first) ? "h2" : "h3";
    return write(
      level,
      undefined,
      joinLines(second === undefined ? [[first]] : tidy.map((line) => [line])),
    );
  }
  if (/^(?:[*·•#~=_—–-]\s*){1,}$/u.test(tidy.join(""))) return write("p", "break", ["* * *"]);
  const areVerses = tidy.length > 1 && tidy.every((line) => line.length <= VERSE);
  const inside = areVerses ? joinLines(tidy.map(readMarks)) : readMarks(tidy.join(" "));
  return write("p", areVerses ? "verses" : undefined, inside);
}

/** A title stands alone, or with the name of the chapter under its number. */
function isTitle(first: string, lineCount: number): boolean {
  if (lineCount > 2 || first.length > LONGEST_TITLE) return false;
  return (
    BARE_NUMBER.test(first) || LOUD.test(first) || (CHAPTER.test(first) && !/[,;]$/.test(first))
  );
}
