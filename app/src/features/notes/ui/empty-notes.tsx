// What a list says before there is a note: how one is made.
import type { ReactNode } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { notesWords } from "../words.ts";
import "./empty-notes.css";

/** Draws it. */
export function EmptyNotes(): ReactNode {
  const say = useWords(notesWords);
  return (
    <div className="notes-empty">
      <p>{say("empty")}</p>
      <p>{say("empty.how")}</p>
      <p>{say("empty.bookmark")}</p>
    </div>
  );
}
