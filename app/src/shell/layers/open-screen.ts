// An open screen, and how the address writes it: `#main.settings/full.reader:4f2a/sheet.contents`, from bottom to top.
import { isScreenName, type ScreenName } from "./feature.ts";

/** A screen that is open, and the book it shows. */
export interface OpenScreen {
  readonly name: ScreenName;
  /** The id of a book on the shelf. Missing for a screen that shows none. */
  readonly bookId?: string | undefined;
}

// Whoever sees the address, such as someone who reads the history of the browser, must not learn a title from it. An id has
// no space and no Cyrillic, so most titles are refused. The longest one of ours, a fingerprint, has 64 characters.
const BOOK_ID = /^[A-Za-z\d-]{1,128}$/;

/** Tells whether a text can stand in the address as the id of a book. */
export function isBookId(text: string): boolean {
  return BOOK_ID.test(text);
}

/**
 * Stands for a book whose id cannot be one, such as a title that a hand has written into the address. No record has it, so
 * the book counts as missing and the reader is told, and the text itself is not kept.
 */
export const NO_BOOK = "0";

/** Returns the screens that an address names, and leaves out what is no screen. */
export function readAddress(hash: string): readonly OpenScreen[] {
  return hash.slice(1).split("/").flatMap(readScreen);
}

function readScreen(text: string): readonly OpenScreen[] {
  const [name = "", ...rest] = text.split(":");
  if (!isScreenName(name)) return [];
  if (rest.length === 0) return [{ name }];
  const bookId = rest.join(":");
  return [{ name, bookId: isBookId(bookId) ? bookId : NO_BOOK }];
}

/** Writes one screen as the address does. Two screens with the same text are the same one. */
export function writeScreen({ name, bookId }: OpenScreen): string {
  return bookId === undefined ? name : `${name}:${bookId}`;
}

/** Writes what stands after the page in the address: `#main.a/sheet.menu`, or nothing when no screen is open. */
export function writeAddress(screens: readonly OpenScreen[]): string {
  return screens.length === 0 ? "" : `#${screens.map(writeScreen).join("/")}`;
}

/** Keeps each screen once. One that is named twice shows the book that it was asked for last. */
export function withoutRepeats(screens: readonly OpenScreen[]): readonly OpenScreen[] {
  return [...new Map(screens.map((screen) => [screen.name, screen])).values()];
}

/**
 * Leaves out a screen whose book is not on the shelf, and all that lies over it: that was opened from there.
 *
 * @param screens - From bottom to top.
 * @param missing - The ids of the books that are not there.
 */
export function withoutMissingBooks(
  screens: readonly OpenScreen[],
  missing: ReadonlySet<string>,
): readonly OpenScreen[] {
  const lowest = screens.findIndex(({ bookId }) => bookId !== undefined && missing.has(bookId));
  return lowest === -1 ? screens : screens.slice(0, lowest);
}
