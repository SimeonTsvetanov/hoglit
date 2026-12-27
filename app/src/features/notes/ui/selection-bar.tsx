// What can be done with the words that are selected on the page, or with a highlight that was tapped: five actions at most.
// "Translate" and "Share" let the words leave the app, each when it is pressed and never before.
// Words that are highlighted already keep one colour: the new one takes the place of the old, and "Remove" takes it away.
// "Removed" then lies over the page for six seconds, or until the page is tapped.
import type { Failure, SelectedText } from "@app/core/contracts";
import type { HighlightColour } from "@app/core/library";
import type { KeptNote } from "@app/core/notes";
import { type ReactNode, useEffect, useState } from "react";
import {
  FailureNote,
  type PartProps,
  RemovedLine,
  SlotParts,
  useBookId,
} from "../../../shell/layers/index.ts";
import { Action } from "../../../shell/look/index.ts";
import { type OpenBook, useOpenBook } from "../../../shell/reading/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { openNote } from "../chosen-note.ts";
import { SHARE, TRANSLATE } from "../drawings.ts";
import { shareOf, translateOf } from "../hand-over.ts";
import { highlightOf, lastColour } from "../make-note.ts";
import { highlightOver, highlightsUnder, removeHighlights } from "../over-highlights.ts";
import { useNotes } from "../use-notes.ts";
import { notesWords } from "../words.ts";
import { ColourChoice } from "./colour-choice.tsx";
import { CopyButton } from "./copy-button.tsx";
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
    return <RemovedHighlight onUndo={() => store.undo(markId)} onLeave={book.putDown} />;
  }
  const note = notes.find(({ id }) => id === markId);
  return note && <ForHighlight context={context} book={book} note={note} />;
}

/** How long "Removed" lies over the page. Long enough to read two words and reach "Undo". */
const REMOVED_STAYS_MS = 6000;

interface RemovedHighlightProps {
  readonly onUndo: () => Promise<Failure | undefined>;
  /** Takes the bar off the page. */
  readonly onLeave: () => void;
}

/**
 * "Removed" with "Undo", over the page that the reader wants to go on with: it leaves by itself, and a tap on the page takes
 * it away at once (the reader screen). A pointer that rests on it holds it. In a list the same line stays, for there it hides nothing.
 */
function RemovedHighlight({ onUndo, onLeave }: RemovedHighlightProps): ReactNode {
  const [isHeld, setIsHeld] = useState(false);
  useEffect(() => {
    if (isHeld) return undefined;
    const timer = window.setTimeout(onLeave, REMOVED_STAYS_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [isHeld, onLeave]);
  return (
    <div
      className="notes-bar"
      onPointerEnter={({ pointerType }) => {
        setIsHeld(pointerType === "mouse");
      }}
      onPointerLeave={() => {
        setIsHeld(false);
      }}
    >
      <RemovedLine onUndo={onUndo} />
    </div>
  );
}

interface ForSelectedProps extends PartProps {
  readonly book: OpenBook;
  readonly text: SelectedText;
}

/** Nothing is kept before a colour or "Note" is pressed. Over a highlight, "Remove" stands where "Share" is otherwise. */
function ForSelected({ context, book, text }: ForSelectedProps): ReactNode {
  const say = useWords(notesWords);
  const { store, notes } = useNotes(context);
  const [failure, setFailure] = useState<Failure>();
  const share = shareOf(context);
  const under = highlightsUnder(notes, book, text);
  const [only] = under.length === 1 ? under : [];
  const highlight = async (colour: HighlightColour): Promise<string | undefined> => {
    const kept = await highlightOver(store, under, highlightOf(book, text, colour));
    setFailure(kept.ok ? undefined : kept.error);
    if (kept.ok) book.putDown();
    return kept.ok ? kept.value : undefined;
  };
  const write = async (): Promise<void> => {
    // The note of a highlight that lies there is the one to write on, in the colour that it has.
    const id = only?.id ?? (await highlight(lastColour(notes)));
    if (only !== undefined) book.putDown();
    if (id !== undefined) openNote(id, book.bookId);
  };
  const remove = async (): Promise<void> => {
    const refused = await removeHighlights(store, under);
    setFailure(refused);
    if (refused === undefined) book.putDown();
  };
  return (
    <div className="notes-bar" role="group" aria-label={say("selected")}>
      {failure && <FailureNote failure={failure} />}
      <ColourChoice chosen={only?.colour} onChoose={(colour) => void highlight(colour)} />
      <div className="notes-actions">
        <Action icon="notes" text={say("note")} onClick={() => void write()} />
        <SlotParts slot="reader.word" />
        <TranslateAction context={context} words={text.words} />
        <CopyButton words={text.words} />
        {under.length > 0 && (
          <Action icon="remove" text={say("remove")} onClick={() => void remove()} />
        )}
        {under.length === 0 && share && (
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

interface TranslateActionProps extends PartProps {
  readonly words: string;
}

/** "Translate": the words in Google Translate, to be read in the language of the app. Not there where nothing can open it. */
function TranslateAction({ context, words }: TranslateActionProps): ReactNode {
  const say = useWords(notesWords);
  const [language] = useLanguage();
  const translate = translateOf(context, language);
  return (
    translate && (
      <Action
        icon={TRANSLATE}
        text={say("translate")}
        onClick={() => {
          translate(words);
        }}
      />
    )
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
        <TranslateAction context={context} words={note.quote} />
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
