// The sheet of one note: the words of the book, what the reader writes to them, and what can be done with both.
import type { Failure } from "@app/core/contracts";
import type { KeptNote } from "@app/core/notes";
import { type ReactNode, useState } from "react";
import {
  closeScreen,
  FailureNote,
  type PartProps,
  RemovedLine,
  Sheet,
  useBookId,
} from "../../../shell/layers/index.ts";
import { Row, Rows } from "../../../shell/look/index.ts";
import { useKnownBooks, useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { chosenNote } from "../chosen-note.ts";
import { COPY, SHARE } from "../drawings.ts";
import { copyWords, shareOf } from "../hand-over.ts";
import { goToNote } from "../go-to-note.ts";
import type { NotesStore } from "../notes-store.ts";
import { colouredWith } from "../swatch.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import { ColourChoice } from "./colour-choice.tsx";
import { NoteField } from "./note-field.tsx";
import "./note-sheet.css";

/** Shows the note that was opened last. */
export function NoteSheet({ context }: PartProps): ReactNode {
  const say = useWords(notesWords);
  const id = chosenNote() ?? "";
  const { state, notes, removed, store } = useNotes(context);
  const note = notes.find((one) => one.id === id);
  if (state === "reading") return null; // for a moment, and a sentence that flashes by looks like a mistake
  if (note !== undefined) {
    return (
      <Sheet title={say(note.what)} isTall>
        <OpenNote context={context} note={note} store={store} />
      </Sheet>
    );
  }
  return removed.has(id) ? (
    <Sheet title={say("note")}>
      <RemovedLine
        onUndo={() => store.undo(id)}
        onGone={() => {
          closeScreen("sheet.note");
        }}
      />
    </Sheet>
  ) : (
    <Sheet title={say("missing")} isToRead>
      <p>{say("missing.text")}</p>
    </Sheet>
  );
}

interface OpenNoteProps extends PartProps {
  readonly note: KeptNote;
  readonly store: NotesStore;
}

function OpenNote({ context, note, store }: OpenNoteProps): ReactNode {
  const say = useWords(notesWords);
  const [failure, setFailure] = useState<Failure>();
  return (
    <div className="notes-sheet">
      {note.quote !== "" && (
        <blockquote className="notes-quote" ref={colouredWith(note.colour)}>
          {note.quote}
        </blockquote>
      )}
      {failure && <FailureNote failure={failure} />}
      <NoteField
        label={say("text")}
        hint={say("text.hint")}
        text={note.text ?? ""}
        onWritten={async (text) => {
          setFailure(await store.change(note.id, { text }));
        }}
      />
      {note.what === "highlight" && (
        <ColourChoice
          chosen={note.colour}
          onChoose={(colour) => void store.change(note.id, { colour }).then(setFailure)}
        />
      )}
      <NoteWays
        context={context}
        note={note}
        onRemove={() => void store.remove(note.id).then(setFailure)}
      />
    </div>
  );
}

interface NoteWaysProps extends PartProps {
  readonly note: KeptNote;
  readonly onRemove: () => void;
}

/** The rows below the note. */
function NoteWays({ context, note, onRemove }: NoteWaysProps): ReactNode {
  const say = useWords(notesWords);
  const [copied, setCopied] = useState<"copied" | "notCopied">();
  const share = shareOf(context);
  const words = [note.quote, note.text ?? ""].filter((text) => text !== "").join("\n\n");
  const isOnPage = useOpenBook(useBookId())?.seenMarks.includes(note.id) === true;
  const isOnShelf = useKnownBooks(context)?.books.get(note.bookId)?.isOnShelf === true;
  return (
    <>
      <Rows>
        {isOnShelf && !isOnPage && (
          <Row
            icon="book"
            text={say("go")}
            onClick={() => {
              goToNote(note);
            }}
          />
        )}
        {words !== "" && (
          <Row
            icon={copied === "copied" ? "tick" : COPY}
            text={say(copied ?? "copy")}
            onClick={() => {
              void copyWords(words).then((isDone) => {
                setCopied(isDone ? "copied" : "notCopied");
              });
            }}
          />
        )}
        {share && words !== "" && (
          <Row
            icon={SHARE}
            text={say("share")}
            onClick={() => {
              share(words);
            }}
          />
        )}
      </Rows>
      <Rows>
        <Row icon="remove" text={say("remove")} onClick={onRemove} />
      </Rows>
    </>
  );
}
