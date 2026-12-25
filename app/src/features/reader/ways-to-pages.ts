// What others do with the pages of a reading beside turning them: they lay marks on them and read their text. It can be asked for
// before the first page is there, and after the book has closed.
import type { OpenPages } from "@app/core/contracts";
import { createMarksInWait } from "./marks-in-wait.ts";
import { createTextInWait } from "./text-in-wait.ts";

/** The ways to the pages, open between `begin` and `end`. */
interface WaysToPages {
  readonly begin: (pages: OpenPages) => void;
  readonly end: () => void;
  readonly ways: Pick<OpenPages, "mark" | "seenMarks" | "deselect" | "readText">;
}

/** Creates them. */
export function createWaysToPages(): WaysToPages {
  const marks = createMarksInWait();
  const text = createTextInWait();
  return {
    begin: (pages) => {
      marks.begin(pages);
      text.begin(pages);
    },
    end: () => {
      marks.end();
      text.end();
    },
    ways: { ...marks.ways, readText: text.readText },
  };
}
