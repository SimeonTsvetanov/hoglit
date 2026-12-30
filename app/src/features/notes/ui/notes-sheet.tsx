// The notes of the book that is open, over its page.
import type { ReactNode } from "react";
import { FailureNote, type PartProps, Sheet, useBookId } from "../../../shell/layers/index.ts";
import { useKnownBooks } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { groupNotes } from "../noted-books.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import { EmptyNotes } from "./empty-notes.tsx";
import { NotesList } from "./notes-list.tsx";
import { SaveNotes } from "./save-notes.tsx";
import "./notes-screen.css";

/** Shows them, with the way to a file for this book alone. */
export function NotesSheet({ context }: PartProps): ReactNode {
  const say = useWords(notesWords);
  const bookId = useBookId() ?? "";
  const { state, notes, removed, failure } = useNotes(context);
  const known = useKnownBooks(context);
  if (state === "reading" || known === undefined) return null; // for a moment
  const own = notes.filter((note) => note.bookId === bookId);
  const isEmpty = own.length === 0 && ![...removed.values()].some((one) => one.bookId === bookId);
  return (
    <Sheet title={say("inBook")} isTall isToRead={isEmpty && failure === undefined}>
      <div className="notes-screen">
        {failure && <FailureNote failure={failure} />}
        {isEmpty && state === "read" && <EmptyNotes isHeard={known.recordings.has(bookId)} />}
        {!isEmpty && <NotesList context={context} bookId={bookId} notes={own} known={known} />}
        {own.length > 0 && (
          <SaveNotes context={context} groups={groupNotes(own, known)} known={known} />
        )}
      </div>
    </Sheet>
  );
}
