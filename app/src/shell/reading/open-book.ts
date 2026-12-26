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
import { measureBook } from "@app/core/sessions";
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
  /** Whether a voice reads the book aloud now. */
  readonly isReadAloud: boolean;
  /** How fast this reader reads. */
  readonly wordsPerMinute: number;
  /** Goes to the sentence around a place. The next Back returns to the page that was open before. */
  readonly goTo: (place: Locator) => void;
  /**
   * Shows the page with a place because a voice has come there. No Back returns from it, as from a turned page.
   *
   * @param way - `"turn"`: it is on the next page as a rule, so one page is turned. `"jump"`: it can be anywhere.
   */
  readonly follow: (place: Locator, way: "turn" | "jump") => Promise<void>;
  /**
   * Says that a voice begins to read aloud, or has ended. Until then the time and the place of the reader are written down by
   * the module that has the voice, and not by the one that shows the book.
   */
  readonly readAloud: (isReadAloud: boolean) => void;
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

/**
 * Says whether a book has no word that could be searched or read aloud, as a comic. `false` until its text was counted: nobody can
 * know yet.
 */
export function hasNoWords({ outline }: Pick<OpenBook, "outline">): boolean {
  return outline !== undefined && measureBook(outline).words === 0;
}

/** Calls back whenever the open book changes, and when it closes. Returns the function that ends it. */
export const followOpenBook = (onChange: () => void): (() => void) => subscribers.add(onChange);

/** Does what {@link currentBook} does, and draws the component again when the book changes. */
export function useOpenBook(bookId: string | undefined): OpenBook | undefined {
  return useSyncExternalStore(subscribers.add, () => currentBook(bookId));
}
