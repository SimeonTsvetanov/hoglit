// What lies over the text of a page, and what the reader selects there: the part of the socket of the page engines about it.
import type { Locator } from "./locator.ts";

/** A piece of the text of one chapter. */
export interface TextSpan {
  /** The place of its first letter. */
  readonly from: Locator;
  /** The place behind its last letter. */
  readonly to: Locator;
}

/** The text that the reader has selected on the pages. */
export interface SelectedText extends TextSpan {
  /** Its words as one reads them: without soft hyphens, and with one space where the book has a new line. */
  readonly words: string;
  /** How far down the page its middle stands, from 0 at the top to 1: whoever shows something about it keeps clear of it. */
  readonly down: number;
}

/** Something that is kept at a piece of text, such as a highlight. For a bookmark both places are the same. */
export interface PageMark extends TextSpan {
  /** Tells it from every other one. `onMark` and `seenMarks` name it. */
  readonly id: string;
  /** Which one of `markColours` of the dress lies behind the letters. Without a tone nothing is drawn. */
  readonly tone?: string | undefined;
}
