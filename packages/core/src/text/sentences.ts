// Where a sentence ends. Our own rule and not `Intl.Segmenter`: that one knows no "ул." and no "Mr.", and may answer
// differently in each browser and version, while a place, a page and a recording have to mean the same sentence for years.
// What is a letter, a number or a stop in other scripts comes from the Unicode data of the browser. A new version adds
// some, but none that English or Bulgarian writes.
//
// The rule in words, and the texts that measure it: samples/README.md, "How sentences are marked".
import { abbreviationsFor, type Abbreviations } from "./abbreviations.ts";
import { countedText, offsetAfter } from "./counting.ts";

// The four patterns that walk through the text, STOP to OPENING, never begin again inside what they have read, so 100,000
// quotation marks take no longer than any other text. The patterns below them are only given a few characters.

/** One or more marks that can end a sentence, also those of other scripts: ". ?!. … 。". */
const STOP = /[\p{Sentence_Terminal}…]+/gu;
/**
 * What still belongs to the sentence behind its stop: quotation marks and brackets that close there. Some books set a space
 * in front of the last one: "‘Go.’ ” Then", "« Oui. » Il". Only a gap or a long dash on its other side tells it from a mark
 * that opens: "Er ging. »Komm!«".
 */
const CLOSING =
  /["'\p{Pi}\p{Pf}\p{Pe}]*(?:\p{White_Space}[\p{Pf}\p{Pe}]+(?=\p{White_Space}|—|--))*/uy;
/** Spaces, and what has no width in front of them, because the reader does not see it. */
const GAP = /(?:[\u200b-\u200f\u2060\ufeff]*\p{White_Space})*/uy;
/** What stands before the first letter or digit of the next sentence: dashes, quotation marks, brackets. */
const OPENING = /[^\p{L}\p{N}\p{Sentence_Terminal}…]*/uy;

/** The stops of our own scripts part two sentences only with a gap behind: "1.87", "т.е.", "а…б". "。" needs none. */
const NEEDS_GAP = /[.!?…]$/;
/** What parts them as well as a gap. Old books set no space around it: "the ladder?—Why". Old files write "--". */
const LONG_DASH = /^(?:—|--)/;
/** A letter or digit with which a sentence can begin. Only a small letter cannot; many scripts have no small letters. */
const CAN_BEGIN = /^(?!\p{Ll})[\p{L}\p{N}]/u;
/**
 * The number behind "No." and "т.": "14", "II". A letter alone is one only as "V" or "X", else a word or a name: "“No.” I
 * will", "“No.” C’mon". "D" and "M" are left out: they stand for 500 and 1,000, and DID and MIX are words.
 */
const NUMBER = /^(?:\p{N}|(?:[VX]|[IVXLC]{2,})(?![\p{L}’']))/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** The word before a point, with the signs inside it: "ул", "т.е", "д-р", "12.10", "CAN’T". */
const LAST_WORD = /[\p{L}\p{N}][\p{L}\p{N}\p{M}.'’-]*$/u;
/**
 * How much of a word is read on each side of a point. The limit keeps LAST_WORD fast: it tries every letter as a
 * beginning, so without one a chapter of a single endless word would take minutes. It is longer than each word of the
 * table, so that the end of a cut word is never taken for one.
 */
const LONGEST_WORD = 24;

/**
 * Initials: "J", "Ж.-П", "J.R.R", also with the prefix of a name: "D’A", "O’B". No other letter is a prefix, "I’M" is a word.
 * Not "I", which ends a sentence more often than it shortens a name: "So do I. He left." Whether another letter ends one
 * cannot be seen: "a plain and modest D. But" is taken for a name.
 */
const INITIALS = /^(?!I$)(?:(?:^|\.-?)(?:[DdOДдО]['’])?\p{Lu}\p{M}*)+$/u;
/** The number of an item in front of its text: "1", "2.3", "XIV". */
const ITEM_NUMBER = /^(?:[\p{N}.]+|[IVXLC]+)$/u;

/**
 * Returns the offset behind the characters of one kind that stand at `from`. There may be none, so the pattern of a `kind`
 * has the flag "y" and ends in "*": one that fails would send the reader back to offset 0.
 */
function skip(kind: RegExp, text: string, from: number): number {
  kind.lastIndex = from;
  kind.exec(text);
  return kind.lastIndex;
}

/** A point alone, with what stands around it. */
interface Point {
  /** The word before it, or "" when a sign stands there. */
  readonly word: string;
  readonly isAfterFirstWord: boolean;
  readonly isBeforeNumber: boolean;
}

/** Tells whether a point belongs to the word before it, as in "Mr." and "A. B.", and so ends nothing by itself. */
function belongsToWord(
  { word, isAfterFirstWord, isBeforeNumber }: Point,
  abbreviations: readonly Abbreviations[],
): boolean {
  if (INITIALS.test(word) || (isAfterFirstWord && ITEM_NUMBER.test(word))) return true;
  const written = word.toLowerCase();
  return abbreviations.some(
    ({ neverLast, notBeforeNumber }) =>
      neverLast.has(written) || (isBeforeNumber && notBeforeNumber.has(written)),
  );
}

function wordBefore(text: string, point: number): string {
  return LAST_WORD.exec(text.slice(Math.max(0, point - LONGEST_WORD), point))?.[0] ?? "";
}

/** Returns the offsets at which a new sentence begins; the first sentence is not among them. */
function findBeginnings(text: string, language: string | undefined): readonly number[] {
  const abbreviations = abbreviationsFor(language);
  const beginnings: number[] = [];
  let firstLetter = text.search(LETTER_OR_DIGIT); // of the sentence that is being read
  for (const { 0: stop, index } of text.matchAll(STOP)) {
    if (index < firstLetter) continue; // "… Yes": there is no sentence yet that could end
    const afterStop = index + stop.length;
    const afterClosing = skip(CLOSING, text, afterStop);
    const beginning = skip(GAP, text, afterClosing);
    const isApart =
      beginning > afterClosing || LONG_DASH.test(text.slice(beginning, beginning + 2));
    if (!isApart && NEEDS_GAP.test(stop)) continue;

    const nextLetter = skip(OPENING, text, beginning);
    const next = text.slice(nextLetter, nextLetter + LONGEST_WORD);
    if (!CAN_BEGIN.test(next)) continue;

    // Behind a closing quotation mark the word is over, and so is its point: "“No.” 14 people laughed."
    if (stop === "." && afterClosing === afterStop) {
      const word = wordBefore(text, index);
      const isAfterFirstWord = index - word.length === firstLetter;
      const isBeforeNumber = NUMBER.test(next);
      if (belongsToWord({ word, isAfterFirstWord, isBeforeNumber }, abbreviations)) continue;
    }
    beginnings.push(beginning);
    firstLetter = nextLetter;
  }
  return beginnings;
}

/**
 * Cuts a paragraph into its sentences. The parts, joined, are the paragraph again, character for character.
 *
 * @remarks
 * - A space between two sentences belongs to the first of them, so each part but the first begins with its own first
 *   character: a letter, a quotation mark, or the dash of a dialogue. A gap at the beginning of the paragraph stays at the
 *   beginning of the first part. Every part has a letter or a digit, unless the whole paragraph has none.
 * - Soft hyphens change nothing: the same paragraph with and without them has the same sentences.
 * - A line break is a space, however many follow each other, as in HTML. Headings and paragraphs are known only to whoever
 *   lays out the text, so give one at a time.
 *
 * @param paragraph - The text of one heading or paragraph.
 * @param language - The language tag that the book names, such as "bg". It matters only when two languages of the table of
 * abbreviations share an alphabet. With English and Bulgarian every text gets all rows, so today it changes nothing; it is
 * asked for now so that no caller has to change when a third language joins.
 * @returns No part for an empty text.
 *
 * @example
 * splitSentences("— Заспа ли, г-н Пенев? — Заспа.", "bg"); // ["— Заспа ли, г-н Пенев? ", "— Заспа."]
 */
export function splitSentences(paragraph: string, language?: string): readonly string[] {
  if (paragraph === "") return [];
  const text = countedText(paragraph);
  const parts: string[] = [];
  // Back to the paragraph as it was given: `start` is an offset in it, `counted` the same place without soft hyphens.
  let start = 0;
  let counted = 0;
  for (const end of [...findBeginnings(text, language), text.length]) {
    const next = offsetAfter(paragraph, { count: end - counted, from: start });
    parts.push(paragraph.slice(start, next));
    start = next;
    counted = end;
  }
  return parts;
}
