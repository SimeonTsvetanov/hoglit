// The book that the reader has just finished: when they are back on the shelf, it asks how they liked it.
import { useEffect } from "react";
import { openScreen, useIsTop } from "../../shell/layers/index.ts";
import { isStill } from "../../shell/look/index.ts";

/** The hedgehog closes the book and lifts the cup first (feature.companion). Without movement there is only a moment to look. */
const AFTER_SCENE_MS = 3_800;
const AFTER_STILL_MS = 900;

/** What a reader does with the shelf comes first: they find the question in the sheet of the book later. */
const TOUCHES = ["pointerdown", "keydown", "wheel"] as const;

let waiting: string | undefined;
let asked: string | undefined;

/** Says that a book was finished. */
export function tellFinished(bookId: string): void {
  waiting = bookId;
}

/** Says that the question about a book is open: it does not come once more by itself. */
export function tellAsked(bookId: string): void {
  asked = bookId;
}

/** Returns the book to ask about, once. */
export function takeFinished(): string | undefined {
  const bookId = waiting === asked ? undefined : waiting;
  waiting = undefined;
  asked = undefined;
  return bookId;
}

/** Opens the question when the reader comes back to the shelf from the end of a book, and does nothing else there meanwhile. */
export function useFinishedNow(): void {
  const isTop = useIsTop();
  useEffect(() => {
    const bookId = isTop ? takeFinished() : undefined;
    if (bookId === undefined) return undefined;
    const watch = new AbortController();
    const timer = setTimeout(
      () => {
        watch.abort();
        openScreen("sheet.finished-book", { bookId });
      },
      isStill() ? AFTER_STILL_MS : AFTER_SCENE_MS,
    );
    const giveUp = (): void => {
      clearTimeout(timer);
      watch.abort();
    };
    for (const touch of TOUCHES) {
      addEventListener(touch, giveUp, { capture: true, passive: true, signal: watch.signal });
    }
    return giveUp;
  }, [isTop]);
}
