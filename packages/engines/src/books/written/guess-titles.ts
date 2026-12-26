// Finds the titles of chapters in a text that marks none: by the words with which a chapter begins, and by a bare number.
import { textOf } from "../markup/markup.ts";
import type { Content } from "./written-text.ts";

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

/** Returns the heading that a line would be, or `undefined` for one that looks like no title. The line stands alone in its block. */
export function guessHeading(line: string): "h2" | "h3" | undefined {
  if (line.length > LONGEST_TITLE) return undefined;
  const isTitle =
    BARE_NUMBER.test(line) || LOUD.test(line) || (CHAPTER.test(line) && !/[,;]$/.test(line));
  if (!isTitle) return undefined;
  return LARGE_PART.test(line) ? "h2" : "h3";
}

/** Makes headings of the paragraphs that look like titles, in a text where nobody has marked one. */
export function guessTitles(blocks: Content): Content {
  const isMarked = blocks.some((block) => typeof block !== "string" && /^h[1-6]$/.test(block.name));
  if (isMarked) return blocks;
  return dropListedTitles(
    blocks.map((block) => {
      if (typeof block === "string" || block.name !== "p") return block;
      const name = guessHeading(textOf(block).replaceAll(/\s+/g, " ").trim());
      return name === undefined ? block : { ...block, name };
    }),
  );
}

/** Takes the look of a title from those in a list of contents: the next title comes at once, and is no smaller. */
export function dropListedTitles(blocks: Content): Content {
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
