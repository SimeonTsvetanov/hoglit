// How much an FB2 may hold. The numbers follow those of docs/adr/003-where-the-files-of-books-lie.md, "The limits of a book".

const MEGABYTE = 1024 * 1024;

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const FB2_LIMITS = {
  /** The bytes of the file, packed and unpacked. */
  fileBytes: 300 * MEGABYTE,
  /** The bytes of all that stands before the first picture. It is read at once to find the chapters, and let go again. */
  textBytes: 48 * MEGABYTE,
  /** The chapters. */
  chapterCount: 10_000,
  /** The bytes of one picture, as they are written. */
  pictureBytes: 100 * MEGABYTE,
} as const;
