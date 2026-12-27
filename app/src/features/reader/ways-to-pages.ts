// What others do with the pages of a reading beside turning them: they lay marks on them, read their text and ask where a link
// leads. It can be asked for before the first page is there, and after the book has closed.
import type { Failure, OpenPages, Result, TextPoint } from "@app/core/contracts";
import { createMarksInWait } from "./marks-in-wait.ts";
import type { OpenedBook } from "./open-for-reading.ts";
import { createTextInWait } from "./text-in-wait.ts";

/** The ways to the pages, open between `begin` and `end`. */
export interface WaysToPages {
  readonly begin: (opened: Pick<OpenedBook, "pages" | "findLink">) => void;
  readonly end: () => void;
  readonly ways: Pick<OpenPages, "mark" | "seenMarks" | "deselect" | "readText"> & {
    /**
     * Says where a link of the shown chapter leads, by its name there. Nothing before the first page, after the book has
     * closed, and for a book without links.
     */
    readonly findLink: (name: string) => Promise<Result<TextPoint> | undefined>;
  };
}

/**
 * Creates them.
 *
 * @param onFailure - Hears why a link could not be followed, as when its chapter cannot be read: the screen says so.
 */
export function createWaysToPages(onFailure: (failure: Failure) => void): WaysToPages {
  const marks = createMarksInWait();
  const text = createTextInWait();
  let findInBook: OpenedBook["findLink"];
  return {
    begin: ({ pages, findLink }) => {
      marks.begin(pages);
      text.begin(pages);
      findInBook = findLink;
    },
    end: () => {
      marks.end();
      text.end();
      findInBook = undefined;
    },
    ways: {
      ...marks.ways,
      readText: text.readText,
      findLink: async (name) => {
        const found = await findInBook?.(name);
        if (found?.ok === false) onFailure(found.error);
        return found;
      },
    },
  };
}
