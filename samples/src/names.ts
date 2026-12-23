// Every sample by its name. Whoever asks for a sample writes the name, and a name that is not here does not compile. A
// test compares SHELF_NAMES with the folders in shelf/.

/** The books on the shelf with nothing wrong in them. What each one is there for stands in its record. */
export const SHELF_BOOKS = [
  "alice",
  "chestnut-yard",
  "childs-garden",
  "magi",
  "walden-economy",
] as const;

/** One chapter of each language as plain text. */
export const PLAIN_TEXTS = ["alice-1", "chestnut-yard-1"] as const;

/** Chapters of each language in which it is marked by hand where each sentence ends. */
export const MARKED_TEXTS = ["chestnut-yard-2", "magi-marked", "museum-letter"] as const;

/** The name of every folder on the shelf, under what the folder has to hold. */
export const SHELF_NAMES = {
  book: [...SHELF_BOOKS, "hostile"],
  text: PLAIN_TEXTS,
  marked: MARKED_TEXTS,
} as const;

/** Every book that has to open and read as its record says: those of the shelf, and one of them again as a KEPUB. */
export const SOUND_BOOKS = [...SHELF_BOOKS, "chestnut-yard-kepub"] as const;

/** Files that are no longer a whole book: one ends in the middle, the other has lost the file that lists its parts. */
export const DAMAGED_BOOKS = ["damaged-cut", "damaged-package"] as const;

/** Every book, also the damaged, the locked and the hostile ones. */
export const ALL_BOOKS = [...SOUND_BOOKS, ...DAMAGED_BOOKS, "locked", "hostile"] as const;

/** The name of a book with nothing wrong in it. */
export type SoundBookName = (typeof SOUND_BOOKS)[number];
/** The name of a chapter as plain text. */
export type PlainTextName = (typeof PLAIN_TEXTS)[number];
/** The name of a chapter with marked sentences. */
export type MarkedTextName = (typeof MARKED_TEXTS)[number];
/** The name of a folder on the shelf. */
export type ShelfName = (typeof SHELF_NAMES)[keyof typeof SHELF_NAMES][number];
/** The name of any book. */
export type BookName = (typeof ALL_BOOKS)[number];
/** The name of a book that is made from a folder of the shelf when a test asks for it. */
export type MadeBookName = Exclude<BookName, (typeof SHELF_BOOKS)[number]>;
