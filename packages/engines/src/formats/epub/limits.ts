// How much an EPUB may hold. The numbers and their reasons are those of docs/adr/003-where-the-files-of-books-lie.md, "The
// limits of a book".

/** The most that an EPUB may hold. A book with exactly this much still opens. */
export interface EpubLimits {
  /** The bytes of the EPUB itself. */
  readonly fileBytes: number;
  /** The files in its archive, with the folders that its list names. */
  readonly fileCount: number;
  /** The bytes of one file in it, unpacked: the most that lies in memory at once. */
  readonly unpackedBytesOfOne: number;
  /** The bytes of all files in it together, unpacked. */
  readonly unpackedBytes: number;
  /** The bytes of the list of its files, which has to be read in one piece. */
  readonly listBytes: number;
  /** The bytes of a file that says how the book is made, unpacked. Read into a tree, it takes many times its size. */
  readonly documentBytes: number;
  /** The bytes of a chapter, of a style sheet and of the contents, unpacked. As a tree and as text it takes thirty times that. */
  readonly textBytes: number;
  /** The characters in the path of the package document. The path of every other file is written out from it. */
  readonly packagePathLength: number;
}

const MEGABYTE = 1024 * 1024;

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const EPUB_LIMITS: EpubLimits = {
  fileBytes: 300 * MEGABYTE,
  fileCount: 10_000,
  unpackedBytesOfOne: 100 * MEGABYTE,
  unpackedBytes: 1024 * MEGABYTE,
  listBytes: 5 * MEGABYTE,
  documentBytes: 5 * MEGABYTE,
  textBytes: 16 * MEGABYTE,
  packagePathLength: 255,
};
