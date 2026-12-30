// Which book to read now, for the time that the reader has.
import type { ShelfName } from "./shelves.ts";

/** How much time there is. */
export const READING_TIMES = ["moment", "evening", "journey"] as const;
/** One of {@link READING_TIMES}. */
export type ReadingTime = (typeof READING_TIMES)[number];

const HOUR = 3_600;

/** How long a book may still take to suit a time, in seconds. The ends lie over each other: nobody measures an evening. */
const SUITS: Readonly<Record<ReadingTime, { readonly least: number; readonly most: number }>> = {
  moment: { least: 0, most: 1.5 * HOUR },
  evening: { least: HOUR, most: 6 * HOUR },
  journey: { least: 5 * HOUR, most: Number.POSITIVE_INFINITY },
};

/** Wishes come first: the reader has chosen them. Then what was never opened, and only then what lies begun. */
const SHELVES = ["wanted", "new", "started"] as const satisfies readonly ShelfName[];

/** A book that can be offered. */
export interface OfferedBook {
  readonly shelf: ShelfName;
  /** How long it still takes. Missing while nobody has counted it, and for a book of paper. */
  readonly seconds?: number | undefined;
}

/**
 * Returns the books in the order in which they are offered: first those that suit the time, then the others, so that there is
 * always something to offer. A finished book is left out.
 *
 * @param books - Those of one shelf in the order of that shelf: it decides between two that suit equally.
 */
export function pickBooks<Book extends OfferedBook>(
  books: readonly Book[],
  time: ReadingTime,
): readonly Book[] {
  const { least, most } = SUITS[time];
  const suits = ({ shelf, seconds }: Book): boolean =>
    // To go on with a book is right for any moment, however long it still is.
    (time === "moment" && shelf === "started") ||
    (seconds !== undefined && seconds >= least && seconds <= most);
  const inOrder = SHELVES.flatMap((shelf) => books.filter((book) => book.shelf === shelf));
  return [...inOrder.filter(suits), ...inOrder.filter((book) => !suits(book))];
}
