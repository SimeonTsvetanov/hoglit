// Converts a book. The three steps are the same for every format: read what is in the book, prepare its pictures, write the file.
import type { Outline, Publication, Result } from "@app/core/contracts";
import { type BookNature, type PageTarget, PICTURE_RULES, targetsFor } from "@app/core/convert";
import { writeCbz } from "./comic/write-cbz.ts";
import { type BookContent, readContent } from "./content/book-content.ts";
import type { Reading } from "./content/first-look.ts";
import { isFixed, natureOf, pageOf, readFlow, readPictures } from "./content/page-content.ts";
import { writeEpub } from "./epub/write-epub.ts";
import { createPictureShelf, type PictureSource } from "./pictures/picture-shelf.ts";
import { writeFb2 } from "./text/write-fb2.ts";
import { writeHtml } from "./text/write-html.ts";
import { writeText } from "./text/write-text.ts";
import type { Converted, Followed, Wishes, Writer } from "./wishes.ts";
import { writeDocx } from "./word/write-docx.ts";

/** A new format needs a line here and one in `TARGET_FORMATS`. */
const WRITERS: Readonly<Record<PageTarget, Writer>> = {
  epub: writeEpub,
  kepub: writeEpub,
  fb2: writeFb2,
  docx: writeDocx,
  cbz: writeCbz,
  html: writeHtml,
  txt: writeText,
  md: writeText,
};

/** What a book is, and so what it can become. */
export interface Possible {
  readonly nature: BookNature;
  readonly targets: readonly PageTarget[];
}

/** Finds out what an opened book can become. Slow for a long book, because it counts the letters. */
export async function findPossible(book: Publication): Promise<Result<Possible>> {
  // Only a book of pages can be one of pictures, and only such a one has to be counted for it.
  if (!isFixed(book)) return { ok: true, value: { nature: "text", targets: targetsFor("text") } };
  const outline = await book.countOutline();
  if (!outline.ok) return outline;
  const nature = natureOf(book, outline.value);
  return { ok: true, value: { nature, targets: targetsFor(nature) } };
}

/** Reading the book once takes about this share of the whole time. */
const FIRST_SHARE = 0.25;

/**
 * Converts an opened book. The caller closes it afterwards.
 *
 * @returns The new file, `undefined` after a stop, or why the book cannot be read.
 */
export async function convertBook(
  book: Publication,
  wishes: Wishes,
  { onProgress, signal }: Followed,
): Promise<Result<Converted | undefined>> {
  const read = await readBook(book, {
    signal,
    onChapter: (done, all) => {
      onProgress((FIRST_SHARE * done) / all);
    },
  });
  if (!read.ok || read.value === undefined) return read as Result<undefined>;
  const content = read.value;
  const pictures = createPictureShelf({
    source: sourceOf(book, wishes),
    about: content.about,
    cover: content.cover,
    repairFor: wishes.repairFor,
    target: wishes.target,
  });
  const file = await WRITERS[wishes.target]({
    content,
    pictures,
    wishes,
    signal,
    onChapter: (done) => {
      onProgress(FIRST_SHARE + ((1 - FIRST_SHARE) * done) / content.chapterCount);
    },
  });
  if (!file.ok) return file;
  if (signal.aborted) return { ok: true, value: undefined };
  return { ok: true, value: { file: file.value, report: pictures.report() } };
}

async function readBook(
  book: Publication,
  reading: Reading,
): Promise<Result<BookContent | undefined>> {
  if (!isFixed(book)) return readContent(book, reading);
  const outline: Result<Outline> = await book.countOutline();
  if (!outline.ok) return outline;
  return natureOf(book, outline.value) === "pictures"
    ? { ok: true, value: readPictures(book, outline.value) }
    : readFlow(book, outline.value, reading);
}

/** Pictures by name, and the pages of a comic or a PDF as pictures too. */
function sourceOf(book: Publication, { repairFor }: Wishes): PictureSource {
  const room = PICTURE_RULES[repairFor ?? "large"].box;
  return (name) => {
    const page = pageOf(name);
    return page === undefined || book.fixedPages === undefined
      ? book.loadPicture(name)
      : book.fixedPages.draw(page, room);
  };
}
