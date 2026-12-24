// The page that is open now, for every screen that shows something of it: the reading screen itself, and the sheets over it.
// The shell draws each screen by itself, so they meet here.
import {
  createSubscribers,
  type Locator,
  type Outline,
  type PagesShown,
  type TextPoint,
} from "@app/core/contracts";
import { useSyncExternalStore } from "react";

/** The open page of a book. */
export interface OpenPage {
  /** Missing until the text of the book has been counted. */
  readonly outline: Outline | undefined;
  readonly shown: PagesShown;
  /** How fast this reader reads. */
  readonly wordsPerMinute: number;
  /** Goes to an entry of the contents. The next Back returns to the page that was open before. */
  readonly goTo: (entry: TextPoint) => void;
}

const openPages = new Map<string, OpenPage>();
const subscribers = createSubscribers((cause) => {
  console.error(
    "A function given to the subscribe of the open page failed. The cause follows; repair that function.",
    cause,
  );
});

/** Says which page of a book is open now, or that the book is closed. */
export function showOpenPage(bookId: string, page: OpenPage | undefined): void {
  if (page === undefined) openPages.delete(bookId);
  else openPages.set(bookId, page);
  subscribers.callAll();
}

/** Returns the open page of a book, and draws the component again when that changes. `undefined` while none is open. */
export function useOpenPage(bookId: string | undefined): OpenPage | undefined {
  return useSyncExternalStore(subscribers.add, () =>
    bookId === undefined ? undefined : openPages.get(bookId),
  );
}

/** Makes a place of an entry in the contents. It has no words around it, so the count and the share lead there. */
export function placeOfEntry(
  outline: Outline | undefined,
  { chapter, charactersBefore }: TextPoint,
  countingRule: number,
): Locator {
  const length = outline?.chapters[chapter]?.characters ?? 0;
  return {
    chapter,
    charactersBefore,
    countingRule: outline?.countingRule ?? countingRule,
    around: { before: "", after: "" },
    progress: length === 0 ? 0 : Math.min(1, charactersBefore / length),
  };
}
