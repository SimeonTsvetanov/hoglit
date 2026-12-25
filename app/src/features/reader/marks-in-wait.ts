// The marks of a reading: they can be given before the first page is there, and lie on it when it comes.
import type { OpenPages, PageMark } from "@app/core/contracts";

/** What others do with the marks and the selected text. */
type MarkWays = Pick<OpenPages, "mark" | "seenMarks" | "deselect">;

/** The marks of one reading. Before `begin` they wait, and after `end` nothing happens any more. */
interface MarksInWait {
  readonly begin: (pages: MarkWays) => void;
  readonly end: () => void;
  readonly ways: MarkWays;
}

/** Creates them. */
export function createMarksInWait(): MarksInWait {
  let pages: MarkWays | undefined;
  let marks: readonly PageMark[] = [];
  return {
    begin: (opened) => {
      pages = opened;
      pages.mark(marks);
    },
    end: () => {
      pages = undefined;
    },
    ways: {
      mark: (next) => {
        marks = next;
        pages?.mark(next);
      },
      seenMarks: () => pages?.seenMarks() ?? [],
      deselect: () => pages?.deselect(),
    },
  };
}
