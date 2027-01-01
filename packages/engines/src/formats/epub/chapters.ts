// The chapters of an EPUB: the files of its reading order, as trees.
import type { Result } from "@app/core/contracts";
import {
  type Archive,
  type BookAddress,
  type BookParts,
  decodeText,
  type FilePictures,
  makePages,
  type MarkupElement,
  readHtml,
} from "@app/engines/books";
import { findContents } from "./contents/find-contents.ts";
import { EPUB_LIMITS } from "./limits.ts";
import type { PackageDocument } from "./package-document.ts";

/** What the chapters are read from. */
interface ChapterSource {
  readonly archive: Archive;
  /** Only what the archive holds. */
  readonly listed: PackageDocument;
  readonly pictures: FilePictures;
  readonly language: string | undefined;
}

/** Makes the chapters of a book, and what finds its contents. */
export function createChapters({
  archive,
  listed,
  pictures,
  language,
}: ChapterSource): BookParts<BookAddress> {
  const types = new Map(listed.spine.map(({ path, mediaType }) => [path, mediaType]));
  const parts = makePages({
    archive,
    pages: listed.spine.map(({ path }) => path),
    readPage: (path) => readFile(archive, path, types.get(path) ?? ""),
    readLists: () =>
      findContents(archive, listed, (address) => parts.goalAt(address) !== undefined),
    pictures,
    language,
  });
  return parts;
}

/** A chapter that is only a picture. "#" is the address of the file itself. */
const PICTURE_PAGE = readHtml('<img src="#">');

async function readFile(
  archive: Archive,
  path: string,
  mediaType: string,
): Promise<Result<MarkupElement>> {
  // Some books have a picture in their reading order, which is no text. A drawing in SVG is one: it can hold words.
  if (mediaType.startsWith("image/") && mediaType !== "image/svg+xml") {
    return { ok: true, value: PICTURE_PAGE };
  }
  const bytes = await archive.read(path, EPUB_LIMITS.textBytes);
  return bytes.ok ? { ok: true, value: readHtml(decodeText(bytes.value)) } : bytes;
}
