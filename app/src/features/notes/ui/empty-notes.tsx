// What a list says before there is a note: how one is made.
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { notesWords } from "../words.ts";
import "./empty-notes.css";

interface EmptyNotesProps {
  /** Whether the book is a recording: it has no words to hold a finger on. */
  readonly isHeard?: boolean;
}

/** Draws it. */
export function EmptyNotes({ isHeard = false }: EmptyNotesProps): ReactNode {
  const say = useWords(notesWords);
  return (
    <div className="notes-empty">
      <p>{say("empty")}</p>
      {!isHeard && <p>{say("empty.how")}</p>}
      <p>{say(isHeard ? "empty.listening" : "empty.bookmark")}</p>
    </div>
  );
}
