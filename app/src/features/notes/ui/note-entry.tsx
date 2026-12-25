// One note in a list: the words of the book, what the reader has written, and where it is. A press leads there.
import type { KeptNote } from "@app/core/notes";
import type { ReactNode } from "react";
import { Icon, IconButton } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { openNote } from "../chosen-note.ts";
import { PEN, RIBBON } from "../drawings.ts";
import { goToNote } from "../go-to-note.ts";
import { colouredWith } from "../swatch.ts";
import { writePlace } from "../write-place.ts";
import { notesWords } from "../words.ts";
import "./note-entry.css";
import "./note-sheet.css";

interface NoteEntryProps {
  readonly note: KeptNote;
  readonly chapter: string | undefined;
  /** The language of the book, for a screen reader and the hyphens. */
  readonly lang: string | undefined;
  /** `false` when the book is not on the shelf: then the note can be read, and leads nowhere. */
  readonly canGo: boolean;
}

/** Draws it, with a small button that opens the note itself. */
export function NoteEntry({ note, chapter, lang, canGo }: NoteEntryProps): ReactNode {
  const say = useWords(notesWords);
  const [language] = useLanguage();
  const inside = (
    <>
      {note.what === "bookmark" && (
        <span className="notes-entry-ribbon" role="img" aria-label={say("bookmark")}>
          <Icon name={RIBBON} />
        </span>
      )}
      <span className="notes-entry-words">
        {note.quote !== "" && (
          <span className="notes-quote" ref={colouredWith(note.colour)} lang={lang}>
            {note.quote}
          </span>
        )}
        {note.text !== undefined && <span className="notes-entry-text">{note.text}</span>}
        <span className="notes-entry-place">{writePlace(note, chapter, language)}</span>
      </span>
    </>
  );
  return (
    <div className="notes-entry">
      {canGo ? (
        <button
          type="button"
          className="notes-entry-way"
          onClick={() => {
            goToNote(note);
          }}
        >
          {inside}
        </button>
      ) : (
        <div className="notes-entry-way">{inside}</div>
      )}
      <IconButton
        icon={PEN}
        label={say("edit")}
        onClick={() => {
          openNote(note.id, note.bookId);
        }}
      />
    </div>
  );
}
