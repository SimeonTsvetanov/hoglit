// The notes in the groups in which they are shown: one for each book, the book with the latest note first.
import type { Outline } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import { type KeptNote, notesOfBook } from "@app/core/notes";
import { findEntryAt, hasChapters } from "@app/core/sessions";

/** What a list knows of the books. */
export interface KnownBooks {
  readonly books: ReadonlyMap<string, Book>;
  /** By the id of the edition. */
  readonly outlines: ReadonlyMap<string, Outline | undefined>;
}

/** The notes of one book. */
export interface NotesGroup {
  readonly bookId: string;
  /** Missing when its record is gone or cannot be read: its notes stay all the same. */
  readonly book: Book | undefined;
  readonly notes: readonly KeptNote[];
}

/** Puts the notes into their books. */
export function groupNotes(
  notes: readonly KeptNote[],
  { books }: KnownBooks,
): readonly NotesGroup[] {
  const newestFirst = notes.toSorted((one, other) => other.changedAt - one.changedAt);
  const bookIds = new Set(newestFirst.map(({ bookId }) => bookId));
  return [...bookIds].map((bookId) => ({
    bookId,
    book: books.get(bookId),
    notes: notesOfBook(notes, bookId),
  }));
}

/** Returns the title of the chapter in which a note stands. `undefined` in a book without chapters, or without a title for it. */
export function chapterOf(
  { editionId, from }: KeptNote,
  { outlines }: KnownBooks,
): string | undefined {
  const outline = outlines.get(editionId);
  if (outline === undefined || !hasChapters(outline)) return undefined;
  const entry = findEntryAt(outline, from);
  const title = entry === undefined ? "" : (outline.contents[entry]?.title ?? "");
  return title === "" ? undefined : title;
}
