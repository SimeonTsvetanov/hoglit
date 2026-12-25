// All notes of the reader, each book with its own.
import type { ReactNode } from "react";
import { FailureNote, type PartProps, Screen } from "../../../shell/layers/index.ts";
import { Section } from "../../../shell/look/index.ts";
import { useSayCount, useWords } from "../../../shell/words/index.ts";
import { groupNotes } from "../noted-books.ts";
import { useKnownBooks } from "../use-known-books.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import { EmptyNotes } from "./empty-notes.tsx";
import { NotesList } from "./notes-list.tsx";
import { SaveNotes } from "./save-notes.tsx";
import "./notes-screen.css";

/** Shows them, the book with the latest note first. */
export function NotesScreen({ context }: PartProps): ReactNode {
  const say = useWords(notesWords);
  const sayCount = useSayCount(notesWords);
  const { state, notes, removed, failure } = useNotes(context);
  const known = useKnownBooks(context);
  if (state === "reading" || known === undefined) return null; // for a moment
  // With those that can still come back, or a book would go away together with its last note and the "Undo" in its place.
  const shown = groupNotes([...notes, ...removed.values()], known);
  const isEmpty = shown.length === 0;
  return (
    <Screen title={say("title")} isToRead={isEmpty && failure === undefined}>
      <div className="notes-screen">
        {failure && <FailureNote failure={failure} />}
        {isEmpty && state === "read" && <EmptyNotes />}
        {notes.length > 0 && (
          <div className="notes-head">
            <p>{sayCount("count", notes.length)}</p>
            <SaveNotes context={context} groups={groupNotes(notes, known)} known={known} />
          </div>
        )}
        {shown.map(({ bookId, book }) => (
          <Section key={bookId} title={book?.title ?? say("noBook")}>
            {book?.isOnShelf === false && <p className="notes-off-shelf">{say("offShelf")}</p>}
            <NotesList context={context} bookId={bookId} notes={notes} known={known} />
          </Section>
        ))}
      </div>
    </Screen>
  );
}
