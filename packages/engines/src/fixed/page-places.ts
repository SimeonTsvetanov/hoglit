// The places of a book whose pages are pictures: each is the beginning of a page.
import type { Locator, OpenPages, PageMark } from "@app/core/contracts";
import { writeLocator } from "@app/core/locator";

/** The place of a page is its beginning. One behind the end, from a file that has changed, is the last. */
export function placeOf(page: number, pageCount: number): Locator {
  return writeLocator("", { chapter: Math.min(page, pageCount - 1), offset: 0 });
}

/** Knows which marks lie on the pages that are seen. In a picture nothing is drawn behind letters, but a page can have a bookmark. */
export function createPageMarks(
  listSeen: () => readonly number[],
): Pick<OpenPages, "mark" | "seenMarks"> {
  let marks: readonly PageMark[] = [];
  return {
    mark: (next) => {
      marks = next;
    },
    seenMarks: () => {
      const seen = listSeen();
      return marks.filter(({ from }) => seen.includes(from.chapter)).map(({ id }) => id);
    },
  };
}
