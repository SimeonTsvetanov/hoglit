// The book that is open now. The module that shows it writes it here, and every module that adds to it reads it here: no feature
// knows another, and the shell draws each screen by itself, so they meet in this file.
import {
  type ChapterText,
  createSubscribers,
  type Locator,
  type Outline,
  type PageMark,
  type PagesShown,
  type Result,
  type SelectedText,
} from "@app/core/contracts";
import { useSyncExternalStore } from "react";

/** What the reader has in hand on the page: a text that was just selected, or a mark that was tapped. */
export type Touched =
  | { readonly text: SelectedText }
  | {
      readonly markId: string;
      /** How far down the page it was tapped, from 0 at the top to 1. */
      readonly down: number;
    };

/** The open book as it is now. Every change is another object. */
export interface OpenBook {
  readonly bookId: string;
  /** Whose text the places are counted in. */
  readonly editionId: string;
  /** Missing until the text of the book has been counted. */
  readonly outline: Outline | undefined;
  readonly shown: PagesShown;
  /** The ids of the marks that can be seen on the page, in the order of the text. */
  readonly seenMarks: readonly string[];
  readonly touched: Touched | undefined;
  /** How fast this reader reads. */
  readonly wordsPerMinute: number;
  /** Goes to the sentence around a place. The next Back returns to the page that was open before. */
  readonly goTo: (place: Locator) => void;
  /**
   * Draws the marks of one module in the place of those that it has given before. Those of others stay.
   *
   * @param owner - The id of the module.
   */
  readonly mark: (owner: string, marks: readonly PageMark[]) => void;
  /** Reads the text of any chapter of the book, without going there. After the book has closed it never answers. */
  readonly readText: (chapter: number) => Promise<Result<ChapterText>>;
  /** Lets go of what was selected or tapped. */
  readonly putDown: () => void;
}

let open: OpenBook | undefined;
const subscribers = createSubscribers((cause) => {
  console.error(
    "A function given to the subscribe of the open book failed. The cause follows; repair that function.",
    cause,
  );
});

/** Says how the open book is now, or that it is closed. Only for the module that shows it. */
export function showOpenBook(bookId: string, now: OpenBook | undefined): void {
  // The screen of the next book can be there before that of the last one has gone.
  if (now === undefined && open?.bookId !== bookId) return;
  open = now;
  subscribers.callAll();
}

/** Returns the open book, or nothing while none is open or it is another one. */
export function currentBook(bookId: string | undefined): OpenBook | undefined {
  return open?.bookId === bookId ? open : undefined;
}

/** Does what {@link currentBook} does, and draws the component again when the book changes. */
export function useOpenBook(bookId: string | undefined): OpenBook | undefined {
  return useSyncExternalStore(subscribers.add, () => currentBook(bookId));
}
