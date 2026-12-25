// What can be done with the words that are selected on the page, or with a highlight that was tapped: five actions at most.
import type { Failure, SelectedText } from "@app/core/contracts";
import type { HighlightColour } from "@app/core/library";
import type { KeptNote } from "@app/core/notes";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, useBookId } from "../../../shell/layers/index.ts";
import { Icon, type IconName } from "../../../shell/look/index.ts";
import { type OpenBook, useOpenBook } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { openNote } from "../chosen-note.ts";
import { SHARE } from "../drawings.ts";
import { shareOf } from "../hand-over.ts";
import { highlightOf, lastColour } from "../make-note.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import { ColourChoice } from "./colour-choice.tsx";
import { CopyButton } from "./copy-button.tsx";
import { RemovedLine } from "./removed-line.tsx";
import "./selection-bar.css";

/** The part for the slot `reader.selection`. */
export function SelectionBar({ context }: PartProps): ReactNode {
  const book = useOpenBook(useBookId());
  const { store, notes, removed } = useNotes(context);
  const touched = book?.touched;
  if (book === undefined || touched === undefined) return null;
  if ("text" in touched) return <ForSelected context={context} book={book} text={touched.text} />;
  const { markId } = touched;
  if (removed.has(markId)) {
    return (
      <div className="notes-bar">
        <RemovedLine onUndo={() => store.undo(markId)} />
      </div>
    );
  }
  const note = notes.find(({ id }) => id === markId);
  return note && <ForHighlight context={context} book={book} note={note} />;
}

interface ForSelectedProps extends PartProps {
  readonly book: OpenBook;
  readonly text: SelectedText;
}

/** Nothing is kept before a colour or "Note" is pressed. */
function ForSelected({ context, book, text }: ForSelectedProps): ReactNode {
  const say = useWords(notesWords);
  const { store, notes } = useNotes(context);
  const [failure, setFailure] = useState<Failure>();
  const share = shareOf(context);
  const highlight = async (colour: HighlightColour): Promise<string | undefined> => {
    const kept = await store.add(highlightOf(book, text, colour));
    setFailure(kept.ok ? undefined : kept.error);
    if (kept.ok) book.putDown();
    return kept.ok ? kept.value : undefined;
  };
  const write = async (): Promise<void> => {
    const id = await highlight(lastColour(notes));
    if (id !== undefined) openNote(id, book.bookId);
  };
  return (
    <div className="notes-bar" role="group" aria-label={say("selected")}>
      {failure && <FailureNote failure={failure} />}
      <ColourChoice onChoose={(colour) => void highlight(colour)} />
      <div className="notes-actions">
        <Action icon="notes" text={say("note")} onClick={() => void write()} />
        <CopyButton words={text.words} />
        {share && (
          <Action
            icon={SHARE}
            text={say("share")}
            onClick={() => {
              share(text.words);
            }}
          />
        )}
      </div>
    </div>
  );
}

interface ForHighlightProps extends PartProps {
  readonly book: OpenBook;
  readonly note: KeptNote;
}

function ForHighlight({ context, book, note }: ForHighlightProps): ReactNode {
  const say = useWords(notesWords);
  const { store } = useNotes(context);
  const [failure, setFailure] = useState<Failure>();
  const attempt = async (done: Promise<Failure | undefined>): Promise<void> => {
    setFailure(await done);
  };
  return (
    <div className="notes-bar" role="group" aria-label={say("highlight")}>
      {failure && <FailureNote failure={failure} />}
      {note.text !== undefined && <p className="notes-bar-text">{note.text}</p>}
      <ColourChoice
        chosen={note.colour}
        onChoose={(colour) => void attempt(store.change(note.id, { colour }))}
      />
      <div className="notes-actions">
        <Action
          icon="notes"
          text={say("note")}
          onClick={() => {
            book.putDown();
            openNote(note.id, book.bookId);
          }}
        />
        <CopyButton words={note.quote} />
        <Action
          icon="remove"
          text={say("remove")}
          onClick={() => void attempt(store.remove(note.id))}
        />
      </div>
    </div>
  );
}

interface ActionProps {
  readonly icon: IconName;
  readonly text: string;
  readonly onClick: () => void;
}

function Action({ icon, text, onClick }: ActionProps): ReactNode {
  return (
    <button type="button" className="notes-action" onClick={onClick}>
      <Icon name={icon} />
      <span>{text}</span>
    </button>
  );
}
