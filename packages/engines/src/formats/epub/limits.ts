// How much an EPUB may hold besides what every archive may. The numbers and their reasons are those of
// docs/adr/003-where-the-files-of-books-lie.md, "The limits of a book".
import { ARCHIVE_LIMITS, type ArchiveLimits, MOST_TEXT_BYTES } from "@app/engines/books";

/** The most that an EPUB may hold. A book with exactly this much still opens. */
export interface EpubLimits extends ArchiveLimits {
  /** The bytes of a file that says how the book is made, unpacked. Read into a tree, it takes many times its size. */
  readonly documentBytes: number;
  /** The bytes of a chapter, of a style sheet and of the contents, unpacked. */
  readonly textBytes: number;
  /** The characters in the path of the package document. The path of every other file is written out from it. */
  readonly packagePathLength: number;
}

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const EPUB_LIMITS: EpubLimits = {
  ...ARCHIVE_LIMITS,
  documentBytes: 5 * 1024 * 1024,
  textBytes: MOST_TEXT_BYTES,
  packagePathLength: 255,
};
