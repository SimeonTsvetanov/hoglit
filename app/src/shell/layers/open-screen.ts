// An open screen, and how the address names it: `#main.settings/full.reader/sheet.contents`, from bottom to top. Which book
// a screen shows never stands there; history-entries.ts keeps it beside the address.
import { isScreenName, needsBook, type ScreenName } from "./feature.ts";

/** A screen that is open, and the book it shows. */
export interface OpenScreen {
  readonly name: ScreenName;
  /** The id of a book on the shelf. Missing for a screen that shows none. */
  readonly bookId?: string | undefined;
}

// A browser writes the state of a tab to its disk, and nobody who looks there may read a title. An id has no space and no
// Cyrillic, so most titles are refused. The longest one of ours, a fingerprint, has 64 characters.
const BOOK_ID = /^[A-Za-z\d-]{1,128}$/;

/** Tells whether a text can be the id of a book. */
export function isBookId(text: string): boolean {
  return BOOK_ID.test(text);
}

/**
 * Stands for the book of an address that nobody has said anything about: written by hand, opened from a link, or older than
 * this rule. No record has this id, so the book counts as missing and the reader is told.
 */
export const NO_BOOK = "0";

/**
 * Returns the screens that an address names, and leaves out what is no screen. One that needs a book gets {@link NO_BOOK},
 * because no address says which; `readScreens` of history-entries.ts knows more.
 */
export function readAddress(hash: string): readonly OpenScreen[] {
  return hash.slice(1).split("/").flatMap(readScreen);
}

function readScreen(text: string): readonly OpenScreen[] {
  // An address from before 2026-12-24 has the id of a book after a ":". It says that there was one. The id itself is not
  // taken: a link that opens a book would tell whoever sees it which one.
  const [name = "", ...oldId] = text.split(":");
  if (!isScreenName(name)) return [];
  return [oldId.length > 0 || needsBook(name) ? { name, bookId: NO_BOOK } : { name }];
}

/**
 * Writes what stands after the page in the address: `#main.a/sheet.menu`, or nothing when no screen is open. It leaves out
 * the books: a browser keeps every address in its history, and may send that to its maker.
 */
export function writeAddress(screens: readonly OpenScreen[]): string {
  return screens.length === 0 ? "" : `#${screens.map(({ name }) => name).join("/")}`;
}

/**
 * Returns a text that two screens share only when they have the same name and show the same book. It is there to compare
 * them: it holds the id of the book, so it must not get into an address, a title or the console.
 */
export function keyOf({ name, bookId }: OpenScreen): string {
  return bookId === undefined ? name : `${name}:${bookId}`;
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
