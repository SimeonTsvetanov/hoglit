// How much a recording may hold. The numbers and their reasons are those of docs/adr/003-where-the-files-of-books-lie.md,
// "The limits of a recording".

const MEGABYTE = 1024 * 1024;

/** The limits of the app. They may grow later, but never shrink: a book that is on the shelf has to stay open. */
export const SOUND_LIMITS = {
  /** All files of one book together. */
  fileBytes: 2048 * MEGABYTE,
  /** The files in one book. */
  fileCount: 2_000,
  /** The list of the files in a ZIP, which has to be read in one piece. */
  listBytes: 5 * MEGABYTE,
  /** One part of what a file says about itself. The largest is its picture. */
  tagBytes: 24 * MEGABYTE,
  /** The chapters of one file, and the marks in all files of a book. */
  chapterCount: 5_000,
} as const;
