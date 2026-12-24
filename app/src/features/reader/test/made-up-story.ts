// Stories of an open book, for the tests of what-was-read.ts: which pages were open, and for how long.
import type { Locator, Outline } from "@app/core/contracts";
import { hasReadChapter, hasReadToEnd, type ReadSoFar, turnPage } from "../what-was-read.ts";
import { OUTLINE, pageStart } from "./made-up-reader.ts";

/** One turn: how many seconds the page was open, and which page came then. */
export type Turn = readonly [seconds: number, page: number];

/** Lists the turns of a story. */
export const turns = (...list: readonly Turn[]): readonly Turn[] => list;

/** Turns page after page, each after so many seconds. */
export const turnThrough = (from: number, to: number, seconds: number): readonly Turn[] =>
  Array.from({ length: to - from }, (_, index) => [seconds, from + index + 1]);

/** What a story can change about the book, and about its last page. */
export interface StoryOptions {
  /** {@link OUTLINE} when it is not given, or `"nothing"` for a text that was not counted. */
  readonly outline?: Outline | "nothing";
  /** Where each page begins, when it is not `pageStart`. */
  readonly placeOf?: (page: number) => Locator;
  /** The active seconds on the page that is open at the end. */
  readonly lastSeconds?: number;
}

/** What was read in a story. */
interface StoryEnd {
  /** The pages that came when the end of a chapter was told. */
  readonly ends: readonly number[];
  readonly isRead: boolean;
}

/** Lets it happen, and asks what was read. */
export function tellStory(
  begin: ReadSoFar,
  story: readonly Turn[],
  { outline: given = OUTLINE, placeOf = pageStart, lastSeconds = 0 }: StoryOptions = {},
): StoryEnd {
  const outline = given === "nothing" ? undefined : given;
  let read = begin;
  let from = begin.furthest;
  const ends: number[] = [];
  for (const [seconds, page] of story) {
    const before = read;
    const to = placeOf(page);
    read = turnPage(before, { from, to, outline, msOnPage: seconds * 1_000 });
    if (hasReadChapter(before, read, outline)) ends.push(page);
    from = to;
  }
  return { ends, isRead: hasReadToEnd(read, { outline, msOnPage: lastSeconds * 1_000 }) };
}

/** Returns the book of these tests with so many words on each of its ten pages. */
export const withWords = (wordsOnPage: number): Outline => ({
  ...OUTLINE,
  chapters: [{ characters: 1_000, words: 10 * wordsOnPage }],
});
