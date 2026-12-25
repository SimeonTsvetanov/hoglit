// The notes of one book: their order, and what the pages draw of them.
import type { PageMark } from "../contracts/index.ts";
import { comparePlaces } from "../locator/index.ts";
import type { KeptNote } from "./records.ts";

/** Returns the notes of a book in the order of its text; of two at one place the older one first. */
export function notesOfBook(notes: readonly KeptNote[], bookId: string): readonly KeptNote[] {
  return notes
    .filter((note) => note.bookId === bookId)
    .toSorted((one, other) => comparePlaces(one.from, other.from) || one.madeAt - other.madeAt);
}

/** Returns a note as the pages mark it. A bookmark has no tone, so nothing is drawn and the pages only say that it is seen. */
export function markOf({ id, from, to = from, colour }: KeptNote): PageMark {
  return { id, from, to, tone: colour };
}
