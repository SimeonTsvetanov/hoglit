// The notes of one book, in the order of its text. One that is removed leaves "Undo" in its place for a few seconds.
import type { ModuleContext } from "@app/core/contracts";
import { type KeptNote, notesOfBook } from "@app/core/notes";
import { type ReactNode, useEffect } from "react";
import { RemovedLine } from "../../../shell/layers/index.ts";
import { Entries } from "../../../shell/look/index.ts";
import type { KnownBooks } from "../../../shell/reading/index.ts";
import { useNotes } from "../use-notes.ts";
import { NoteEntry } from "./note-entry.tsx";

interface NotesListProps {
  readonly context: ModuleContext;
  readonly bookId: string;
  readonly notes: readonly KeptNote[];
  readonly known: KnownBooks;
}

/** Draws them. */
export function NotesList({ context, bookId, notes, known }: NotesListProps): ReactNode {
  const { store, removed } = useNotes(context);
  useEffect(
    () => () => {
      store.forgetRemoved();
    },
    [store],
  );
  const book = known.books.get(bookId);
  return (
    <Entries>
      {notesOfBook([...notes, ...removed.values()], bookId).map((note) => (
        <li key={note.id}>
          {removed.has(note.id) ? (
            <RemovedLine
              onUndo={() => store.undo(note.id)}
              onGone={() => {
                store.forgetRemoved(note.id);
              }}
            />
          ) : (
            <NoteEntry
              note={note}
              known={known}
              lang={book?.language}
              canGo={book?.isOnShelf === true}
            />
          )}
        </li>
      ))}
    </Entries>
  );
}
