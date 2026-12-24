// Where the letters and pictures of a piece stand on the pages of now. kept-place.ts asks it after each turn and each layout.
import { findSeenLetter } from "./choose-place.ts";
import { DRAWN } from "./find-borders.ts";
import { firstBox, letterAt } from "./frame-text.ts";
import { isMovedByBook, type PageAt } from "./moved-by-book.ts";

/** Knows the pages of one piece. Each answer holds until the next layout, but a found letter can be asked again after it. */
export interface PageLetters {
  /**
   * Returns the character at an offset, for whoever asks where it stands. It has no box while it is not drawn.
   *
   * @remarks
   * A letter that the book has moved can lie on another page than its text: before it with a hanging indent, at the end of the
   * chapter with a number that the book places itself. Then it answers with the boxes of the next letter that is not moved. The
   * paginator asks after each layout, so this holds in every size.
   */
  readonly find: (offset: number) => Range | undefined;
  /** Returns the page on which a character is seen, or nothing when it is not drawn. */
  readonly pageOf: (offset: number) => number | undefined;
  /** The same, and nothing either for a letter that the book has moved. */
  readonly pageOfUnmoved: (offset: number) => number | undefined;
  /** Returns the page of the last picture before a character, or nothing when there is none. */
  readonly pageOfPictureBefore: (offset: number) => number | undefined;
}

/**
 * Looks at the letters of a body in the frame.
 *
 * @param text - The text of the body.
 */
export function createPageLetters(body: Element, text: string, pageAt: PageAt): PageLetters {
  const pageOfUnmoved = (offset: number): number | undefined => {
    const letter = letterAt(body, offset);
    if (letter === undefined || isMovedByBook(letter, pageAt)) return undefined;
    const box = firstBox(letter);
    return box && pageAt(box);
  };
  const find = (offset: number): Range | undefined => {
    const letter = letterAt(body, offset);
    if (letter === undefined) return undefined;
    const own = letter.cloneRange();
    const boxes = (): DOMRectList => {
      const next = isMovedByBook(own, pageAt)
        ? findSeenLetter(text, offset + 1, pageOfUnmoved)
        : undefined;
      // Moved, and none near that is not: a long text that the book has placed itself is read where it lies, also when other
      // text follows.
      return ((next && letterAt(body, next.offset)) ?? own).getClientRects();
    };
    // Still a real range, because the paginator also sets the caret there.
    return Object.assign(letter, { getClientRects: boxes });
  };
  return {
    find,
    pageOf: (offset) => {
      const letter = find(offset);
      const box = letter && firstBox(letter);
      return box && pageAt(box);
    },
    pageOfUnmoved,
    pageOfPictureBefore: (offset) => {
      const letter = letterAt(body, offset);
      const picture = [...body.querySelectorAll(DRAWN)].findLast(
        (one) => letter !== undefined && letter.comparePoint(one, 0) < 0,
      );
      const [box] = picture?.getClientRects() ?? [];
      return box && pageAt(box);
    },
  };
}
