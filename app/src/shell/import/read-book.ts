// What a file says about itself, asked of the engine that knows it.
import {
  EDITION_FIELDS,
  type ModuleContext,
  type Picture,
  type Publication,
  type Result,
} from "@app/core/contracts";
import { type BookDescription, describeBook } from "@app/core/library";
import type { GivenFile } from "@app/platform/files";
import * as z from "zod/mini";
import { refuseUnknown } from "./formats.ts";

/** A file that is a book: what its records will hold, before anything of it is kept. */
export interface BookInFile {
  readonly description: BookDescription;
  /** Such as "epub". */
  readonly format: string;
  /** Missing when the file has none that can be shown. */
  readonly cover: Picture | undefined;
}

/** Opens a file, reads what the shelf shows of it and closes it. After a failure, the file is no book we can open. */
export async function readBook(
  context: ModuleContext,
  file: GivenFile,
): Promise<Result<BookInFile>> {
  // Before the engines, because none knows a file without a beginning.
  if (file.size === 0) return { ok: false, error: { code: "FILE_EMPTY" } };
  const opener = await context.openerOf(file);
  if (!opener.ok) return opener.error.code === "FORMAT_UNKNOWN" ? refuseUnknown(file) : opener;
  const opened = await opener.value.open(file);
  if (!opened.ok) return opened;
  const book = opened.value;
  try {
    const description = describeBook(book, file.name);
    const cover = await loadCover(book);
    return { ok: true, value: { description, format: book.format, cover } };
  } finally {
    book.close();
  }
}

/**
 * Loads the cover. A damaged one is no reason to refuse a book, because the shelf draws one from the title. If the whole
 * file has gone, keeping it fails next and says so.
 */
async function loadCover({ cover, loadPicture }: Publication): Promise<Picture | undefined> {
  if (cover === undefined) return undefined;
  const picture = await loadPicture(cover);
  return picture.ok && canBeStored(picture.value) ? picture.value : undefined;
}

/**
 * Tells whether a picture can be a cover. Without a byte it shows nothing. Its type comes from the file, so it can be any
 * text, and the storage takes a wrong one for our mistake.
 */
function canBeStored({ bytes, mediaType }: Picture): boolean {
  if (bytes.length === 0) return false;
  // The fingerprint is not known yet; any text stands for it.
  return z.safeParse(EDITION_FIELDS.cover, { fingerprint: "later", mediaType }).success;
}
