// Packs the files of a book into an EPUB.
import type { Files } from "./files.ts";
import { deflateFile, storeFile, writeZip, type PackedFile } from "./zip.ts";

/**
 * The first file of every EPUB. It tells what the archive is, stored as it is, so that a program finds the words at a fixed
 * place. It is written here because an editor would put a line break at its end, which the format forbids.
 */
const MIMETYPE = storeFile("mimetype", Buffer.from("application/epub+zip"));

/** Returns a plain ZIP with these files, in this order. */
export function packZip(files: Files): Uint8Array<ArrayBuffer> {
  return writeZip([...files].map(([path, bytes]) => deflateFile(path, bytes)));
}

/**
 * Returns the EPUB that holds these files.
 *
 * @param files - The files inside the archive, without `mimetype`.
 * @param extras - Files that are packed already, for a book that is wrong on purpose. They come last.
 */
export function packBook(
  files: Files,
  extras: readonly PackedFile[] = [],
): Uint8Array<ArrayBuffer> {
  const packed = [...files].map(([path, bytes]) => deflateFile(path, bytes));
  return writeZip([MIMETYPE, ...packed, ...extras]);
}
