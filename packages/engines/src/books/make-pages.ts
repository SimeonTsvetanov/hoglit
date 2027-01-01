// The chapters of a book in which each is a page of HTML in a file of its own, as in an EPUB. Nothing of a chapter is kept: each is read
// from the archive when somebody asks, and becomes HTML in `makeChapter`, for counting as for showing.
import type { Result } from "@app/core/contracts";
import type { FilePictures } from "./archive/collect-pictures.ts";
import type { Archive } from "./archive/open-archive.ts";
import { type BookAddress, resolveAddress } from "./archive/paths.ts";
import { collectStyles } from "./chapter/collect-styles.ts";
import type { MarkupElement } from "./markup/markup.ts";
import { type BookParts, makeChapter } from "./publication.ts";

/** What the chapters are read from. */
export interface PageSource extends Pick<BookParts<BookAddress>, "readLists"> {
  readonly archive: Archive;
  /** The paths of the chapters, in the order in which they are read. */
  readonly pages: readonly string[];
  /** Reads the page at one of these paths. */
  readonly readPage: (path: string) => Promise<Result<MarkupElement>>;
  readonly pictures: FilePictures;
  /** Turns an address as the book writes it into one as a page of the web has it. Missing when they are the same. */
  readonly tidyAddress?: (written: string) => string;
  /** The language of a chapter that names none. */
  readonly language: string | undefined;
}

/** Makes the parts of a book out of its pages. */
export function makePages({
  archive,
  pages,
  readPage,
  readLists,
  pictures,
  tidyAddress = (written) => written,
  language = "",
}: PageSource): BookParts<BookAddress> {
  const goalAt = createGoalFinder(archive, pages);
  const pathOf = (chapter: number): string => {
    const path = pages[chapter];
    if (path === undefined) throw new Error(`The book has no chapter ${String(chapter)}.`);
    return path;
  };
  return {
    chapterCount: pages.length,
    goalAt,
    readLists,
    readChapter: async (number) => {
      const path = pathOf(number);
      const file = await readPage(path);
      if (!file.ok) return file;
      const chapter = makeChapter(file.value, {
        language,
        pictureAt: (address) => {
          const found = resolveAddress(path, tidyAddress(address));
          return found && pictures.nameOf(archive.find(found.path) ?? "");
        },
        goalAt: (address) => {
          const found = resolveAddress(path, tidyAddress(address));
          return found && goalAt(found);
        },
      });
      return { ok: true, value: chapter };
    },
    readStyles: ({ file }, number) => collectStyles(file, { archive, path: pathOf(number) }),
    loadPicture: pictures.load,
  };
}

/** Finds the chapter at an address, however the book writes its path. */
function createGoalFinder(
  archive: Archive,
  pages: readonly string[],
): BookParts<BookAddress>["goalAt"] {
  const numbers = new Map(pages.map((path, chapter) => [path, chapter]));
  return ({ path, id }) => {
    const chapter = numbers.get(archive.find(path) ?? "");
    return chapter === undefined ? undefined : { chapter, id };
  };
}
