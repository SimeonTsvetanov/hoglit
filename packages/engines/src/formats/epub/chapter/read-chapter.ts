// The way of one chapter, from its file in the archive to HTML with its measures. Counting and showing both take it, so what
// is counted is what is shown.
import type { Result } from "@app/core/contracts";
import type { Archive } from "../archive.ts";
import { EPUB_LIMITS } from "../limits.ts";
import { decodeText } from "../markup/decode-text.ts";
import type { MarkupElement } from "../markup/markup.ts";
import { readHtml } from "../markup/read-markup.ts";
import type { PackageItem } from "../package-document.ts";
import { type BookAddress, resolveAddress } from "../paths.ts";
import { type LinkGoal, nameLink } from "./link-names.ts";
import { translateChapter } from "./translate-chapter.ts";
import { type WrittenChapter, writeChapter } from "./write-chapter.ts";

/** What a chapter has to know of its book. */
export interface ChapterBook {
  readonly archive: Archive;
  /** The language of the chapters that name none. */
  readonly language: string;
  /** Returns the name of the picture at an address, or `undefined` when the book has none there. */
  readonly pictureAt: (address: BookAddress) => string | undefined;
  /** Returns where a link to an address leads, or `undefined` when no chapter is there. */
  readonly goalAt: (address: BookAddress) => LinkGoal | undefined;
}

/** A chapter that was read. */
export interface ReadChapter extends WrittenChapter {
  /** The styles that stood in its elements. They count after all others. */
  readonly ownStyles: readonly string[];
  /** The tree of its file, which names the other sheets. */
  readonly file: MarkupElement;
}

/** Reads a chapter anew. */
export async function readChapter(
  item: PackageItem,
  { archive, language, pictureAt, goalAt }: ChapterBook,
): Promise<Result<ReadChapter>> {
  const file = await readFile(item, archive);
  if (!file.ok) return file;
  const resolve = (address: string): BookAddress | undefined => resolveAddress(item.path, address);
  const chapter = translateChapter(file.value, {
    pictureAt: (address) => {
      const found = resolve(address);
      return found && pictureAt(found);
    },
    linkTo: (address) => {
      const found = resolve(address);
      const goal = found && goalAt(found);
      return goal && nameLink(goal);
    },
  });
  return {
    ok: true,
    value: {
      ...writeChapter(chapter, language),
      ownStyles: chapter.ownStyles,
      file: file.value,
    },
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
