// Which letter of a page is the place of the reader. Only counting: kept-place.ts looks at the page and tells what stands on it.
import { nextLetter } from "./frame-text.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

/**
 * How many characters before the page a sentence may have begun and still be the place. A longer way back would take the last
 * turn of the reader away with the next layout.
 */
export const LONG_WAY_BACK = 700;

/** Returns the page on which a character is seen, or nothing when the reader cannot see it: then it can be no place. */
export type PageOf = (offset: number) => number | undefined;

/** A letter that is seen, and where. */
export interface SeenLetter {
  readonly offset: number;
  readonly page: number;
}

/** What is known of the piece after a turn. */
interface TurnedPage {
  /** The first letter on the page that is shown. */
  readonly first: SeenLetter;
  readonly pageOf: PageOf;
  /** Returns the page of the last picture that stands before a letter, or nothing when there is none. */
  readonly pageOfPictureBefore: (letter: number) => number | undefined;
}

/**
 * Returns the letter to keep: the beginning of the sentence in which the page begins. When that sentence began too far back
 * or fills the page before, it is the first letter of the page.
 */
export function choosePlace(
  { text, findSentenceStart }: Pick<ReadyPiece, "text" | "findSentenceStart">,
  { first, pageOf, pageOfPictureBefore }: TurnedPage,
): number {
  const start = nextLetter(text, findSentenceStart(first.offset));
  if (first.offset - start > LONG_WAY_BACK) return first.offset;
  const { offset, page } = findSeenLetter(text, start, pageOf) ?? first;
  const beginsPage =
    pageOfLetterBefore(text, start, pageOf) !== page && pageOfPictureBefore(start) !== page;
  const fillsPageBefore = page < first.page - 1 || (page === first.page - 1 && beginsPage);
  return fillsPageBefore ? first.offset : offset;
}

/**
 * Finds the first letter from `start` on that is seen. A book can hide the head of a sentence, such as the number of a printed
 * page, and some characters have no width.
 *
 * @returns Nothing when there is none within {@link LONG_WAY_BACK}.
 */
export function findSeenLetter(
  text: string,
  start: number,
  pageOf: PageOf,
): SeenLetter | undefined {
  const isNear = (offset: number): boolean =>
    offset < text.length && offset - start <= LONG_WAY_BACK;
  for (
    let offset = nextLetter(text, start);
    isNear(offset);
    offset = nextLetter(text, offset + 1)
  ) {
    const page = pageOf(offset);
    if (page !== undefined) return { offset, page };
  }
  return undefined;
}

/** Returns the page of the last letter before `end` that is seen, or nothing when there is none near. */
function pageOfLetterBefore(text: string, end: number, pageOf: PageOf): number | undefined {
  for (let offset = end - 1; offset >= Math.max(0, end - LONG_WAY_BACK); offset -= 1) {
    const page = /\S/.test(text.charAt(offset)) ? pageOf(offset) : undefined;
    if (page !== undefined) return page;
  }
  return undefined;
}
