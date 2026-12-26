// The way of one chapter through this module, for its own tests.
import { type ChapterNames, makeChapter, type ReadChapter } from "../publication.ts";
import { readHtml } from "../markup/read-markup.ts";

/** Makes a chapter out of a page. The book has the picture "sea.png" and this one chapter. */
export function translated(page: string, names: Partial<ChapterNames> = {}): ReadChapter {
  return makeChapter(readHtml(page), {
    language: "",
    pictureAt: (address) => (/^pictures\/sea.png$/i.test(address) ? "p0" : undefined),
    goalAt: () => undefined,
    ...names,
  });
}
