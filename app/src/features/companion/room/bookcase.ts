// The spines in the bookcase: one for each book on the shelf, always the same one for the same book.
import type { Stored } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import { BOOK_COLOURS } from "./room-colours.ts";

/** One spine, in the units of the drawing of the wall. */
export interface Spine {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly height: number;
  readonly colour: string;
  /** Which of the small marks the spine has: a line, two lines, a label or none. */
  readonly mark: 0 | 1 | 2 | 3;
  readonly isFinished: boolean;
}

/** So many stand on one board, and there are so many boards. */
export const BOOKS_PER_BOARD = 9;
/** How many boards the bookcase has. The small things stand on those that no book needs. */
export const BOARDS = 5;
const PLACES = BOOKS_PER_BOARD * BOARDS;
/** Where the first board lies, and how far it is to the next one. */
const FIRST_BOARD = 183.2;
const BOARD_STEP = 37.2;
const FIRST_SPINE = 144;
const SPINE_STEP = 10;
const MARKS = [0, 1, 2, 3] as const;

/** A number that belongs to an id for ever. The books keep their colours when another one is added. */
export function numberOfId(id: string): number {
  return Array.from(id).reduce((sum, sign) => (sum * 31 + (sign.codePointAt(0) ?? 0)) % 9973, 7);
}

/** Lists the spines in the order in which the books came. Of more books than there are places, the newest are seen. */
export function spinesOf(books: readonly Stored<Book>[]): readonly Spine[] {
  return books
    .filter(({ isOnShelf }) => isOnShelf)
    .toSorted((a, b) => a.addedAt - b.addedAt || (a.id < b.id ? -1 : 1))
    .slice(-PLACES)
    .map(({ id, isFinished }, index) => {
      const number = numberOfId(id);
      const height = 22 + (number % 9);
      const board = Math.floor(index / BOOKS_PER_BOARD);
      return {
        id,
        x: FIRST_SPINE + (index % BOOKS_PER_BOARD) * SPINE_STEP,
        y: FIRST_BOARD + board * BOARD_STEP - height,
        height,
        colour: BOOK_COLOURS[number % BOOK_COLOURS.length] ?? BOOK_COLOURS[0],
        mark: MARKS[number % MARKS.length] ?? 0,
        isFinished,
      };
    });
}

/** Returns the colours of the covers on the board of the year, one for each finished book, as many as have a place. */
export function coversOf(finished: number): readonly string[] {
  return Array.from(
    { length: Math.min(finished, 21) },
    (_, index) => BOOK_COLOURS[(index * 3) % BOOK_COLOURS.length] ?? BOOK_COLOURS[0],
  );
}
