// Lays the notes of a book on its pages for as long as it is open.
import { markOf, notesOfBook } from "@app/core/notes";
import type { FollowBook } from "../../shell/layers/index.ts";
import { currentBook } from "../../shell/reading/index.ts";
import { notesOf } from "./notes-store.ts";

/** The part for the slot `reader.opened`. */
export const followBook: FollowBook = (bookId, context) => {
  const store = notesOf(context);
  const mark = (): void => {
    const book = currentBook(bookId);
    if (book === undefined) return;
    // The places of another edition are counted in another text.
    const notes = notesOfBook(store.current().notes, bookId).filter(
      ({ editionId }) => editionId === book.editionId,
    );
    book.mark("feature.notes", notes.map(markOf));
  };
  const end = store.subscribe(mark);
  void store.reload();
  return end;
};
