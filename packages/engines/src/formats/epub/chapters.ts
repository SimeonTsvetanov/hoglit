// The chapters of an open EPUB. Nothing of a chapter is kept: each is read from the archive when somebody asks, and becomes HTML in
// `makeChapter` of engine.books, for counting as for showing.
import type { Result } from "@app/core/contracts";
import {
  type Archive,
  type BookAddress,
  type BookParts,
  decodeText,
  makeChapter,
  type MarkupElement,
  readHtml,
  resolveAddress,
} from "@app/engines/books";
import { collectStyles } from "./chapter/collect-styles.ts";
import { findContents } from "./contents/find-contents.ts";
import { EPUB_LIMITS } from "./limits.ts";
import type { PackageDocument, PackageItem } from "./package-document.ts";
import type { Pictures } from "./pictures.ts";

/** What the chapters are read from. */
interface ChapterSource {
  readonly archive: Archive;
  /** Only what the archive holds. */
  readonly listed: PackageDocument;
  readonly pictures: Pictures;
  readonly language: string | undefined;
}

/** Makes the chapters of a book, and what finds its contents. */
export function createChapters({
  archive,
  listed,
  pictures,
  language = "",
}: ChapterSource): Omit<BookParts<BookAddress>, "loadPicture"> {
  const { spine } = listed;
  const numbers = new Map(spine.map(({ path }, chapter) => [path, chapter]));
  const goalAt: BookParts<BookAddress>["goalAt"] = ({ path, id }) => {
    const chapter = numbers.get(archive.find(path) ?? "");
    return chapter === undefined ? undefined : { chapter, id };
  };
  const itemOf = (chapter: number): PackageItem => {
    const item = spine[chapter];
    if (item === undefined) throw new Error(`The book has no chapter ${String(chapter)}.`);
    return item;
  };
  return {
    chapterCount: spine.length,
    goalAt,
    readLists: () => findContents(archive, listed, (address) => goalAt(address) !== undefined),
    readChapter: async (number) => {
      const item = itemOf(number);
      const file = await readFile(item, archive);
      if (!file.ok) return file;
      const chapter = makeChapter(file.value, {
        language,
        pictureAt: (address) => {
          const found = resolveAddress(item.path, address);
          return found && pictures.nameOf(archive.find(found.path) ?? "");
        },
        goalAt: (address) => {
          const found = resolveAddress(item.path, address);
          return found && goalAt(found);
        },
      });
      return { ok: true, value: chapter };
    },
    readStyles: ({ file }, number) => collectStyles(file, { archive, path: itemOf(number).path }),
  };
}

/** A chapter that is only a picture. "#" is the address of the file itself. */
const PICTURE_PAGE = readHtml('<img src="#">');

async function readFile(
  { path, mediaType }: PackageItem,
  archive: Archive,
): Promise<Result<MarkupElement>> {
  // Some books have a picture in their reading order, which is no text. A drawing in SVG is one: it can hold words.
  if (mediaType.startsWith("image/") && mediaType !== "image/svg+xml") {
    return { ok: true, value: PICTURE_PAGE };
  }
  const bytes = await archive.read(path, EPUB_LIMITS.textBytes);
  return bytes.ok ? { ok: true, value: readHtml(decodeText(bytes.value)) } : bytes;
}
