// How much a MOBI may hold. The numbers follow those of docs/adr/003-where-the-files-of-books-lie.md, "The limits of a book".

const MEGABYTE = 1024 * 1024;

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const MOBI_LIMITS = {
  /** The bytes of the text, packed and unpacked. It stays in memory while the book is open. */
  textBytes: 48 * MEGABYTE,
  /** The bytes of one piece of the text, unpacked. Every program writes 4 KB. */
  pieceBytes: 64 * 1024,
  /** The chapters. */
  chapterCount: 10_000,
  /** The lines of one list, such as the contents. */
  lineCount: 200_000,
  /** The bytes of one picture, and of any other single record. */
  recordBytes: 100 * MEGABYTE,
} as const;
