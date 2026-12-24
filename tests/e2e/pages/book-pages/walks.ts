// Walks through an open book, from one end to the other, for the specs that look at every page.
import type { TurnWay } from "@app/core/contracts";

/** What a walk needs of the pages. */
interface WalkedPages {
  /** Returns the words that can be read now. */
  readonly shownWords: () => readonly string[];
  /** Turns once, and tells whether the end of the book stands on the page. */
  readonly turn: (way: TurnWay) => Promise<boolean>;
}

/** Creates the two walks. */
export function createWalks({ shownWords, turn }: WalkedPages): {
  /** Turns until the end of the book, and returns the words of each page. */
  readonly walk: () => Promise<readonly (readonly string[])[]>;
  /** Turns back until the page stays the same: that is the beginning of the book. */
  readonly turnToBeginning: () => Promise<void>;
} {
  return {
    walk: async () => {
      const walked = [shownWords()];
      for (let isEnd = false; !isEnd;) {
        isEnd = await turn("forward");
        walked.push(shownWords());
      }
      return walked;
    },
    turnToBeginning: async () => {
      for (let isFirst = false; !isFirst;) {
        const [before] = shownWords();
        await turn("back");
        isFirst = shownWords()[0] === before;
      }
    },
  };
}
