// How much a file with a book may hold. The numbers and their reasons are those of docs/adr/003-where-the-files-of-books-lie.md,
// "The limits of a book".

/** The most that a ZIP with a book may hold. A book with exactly this much still opens. */
export interface ArchiveLimits {
  /** The bytes of the ZIP itself. */
  readonly fileBytes: number;
  /** The files in it, with the folders that its list names. */
  readonly fileCount: number;
  /** The bytes of one file in it, unpacked: the most that lies in memory at once. */
  readonly unpackedBytesOfOne: number;
  /** The bytes of all files in it together, unpacked. */
  readonly unpackedBytes: number;
  /** The bytes of the list of its files, which has to be read in one piece. */
  readonly listBytes: number;
}

const MEGABYTE = 1024 * 1024;

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const ARCHIVE_LIMITS: ArchiveLimits = {
  fileBytes: 300 * MEGABYTE,
  fileCount: 10_000,
  unpackedBytesOfOne: 100 * MEGABYTE,
  unpackedBytes: 1024 * MEGABYTE,
  listBytes: 5 * MEGABYTE,
};

/**
 * The most bytes of a text that is read into a tree at once: a chapter, a style sheet, a list of contents. As a tree and as text
 * it takes thirty times that.
 */
export const MOST_TEXT_BYTES: number = 16 * MEGABYTE;
