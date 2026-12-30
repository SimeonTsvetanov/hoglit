// What the shelf says after a book was removed: "Undo" for a few seconds, or why the book is still there.
import { type ReactNode, useEffect, useRef } from "react";
import { FailureNote, usePassingNote } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { carryCover } from "../../../shell/motion/index.ts";
import { coverOnShelf } from "../open-book.ts";
import { closeRemovalFailure, endRemoval, undoRemoval, useRemoval } from "../removal.ts";
import { libraryWords } from "../words.ts";
import "./removal-note.css";

/** Who hears of the buttons of the note. */
export interface RemovalNoteProps {
  /** The reader has taken the removal back. Shows the book, and calls `onShown` when it is in its place again. */
  readonly onUndo: (bookId: string, onShown: () => void) => void;
  /** The note goes and takes the button that has the focus with it. */
  readonly onFocusLost: () => void;
}

/** Draws what there is to say. It stands in a place that a screen reader knows already (removal-place.tsx). */
export function RemovalNote({ onUndo, onFocusLost }: RemovalNoteProps): ReactNode {
  const say = useWords(libraryWords);
  const { undoable, failure } = useRemoval();
  return (
    <>
      {failure && (
        <div className="library-removed">
          <FailureNote failure={failure} isInStatus />
          <IconButton
            icon="close"
            label={say("removal.close")}
            onClick={() => {
              closeRemovalFailure();
              onFocusLost();
            }}
          />
        </div>
      )}
      {undoable && (
        // The key begins its seconds anew for each book.
        <UndoNote key={undoable.bookId} title={undoable.title} {...{ onUndo, onFocusLost }} />
      )}
    </>
  );
}

function UndoNote({
  title,
  onUndo,
  onFocusLost,
}: RemovalNoteProps & { readonly title: string }): ReactNode {
  const say = useWords(libraryWords);
  const undo = useRef<HTMLButtonElement>(null);
  // It passes by itself, and with a touch anywhere else: the book is then gone for good.
  const note = usePassingNote<HTMLDivElement>(() => {
    const hadFocus = note.current?.contains(document.activeElement) === true;
    void endRemoval();
    if (hadFocus) onFocusLost();
  });
  useEffect(() => {
    // The button that was pressed has gone with its book.
    if (document.activeElement === document.body) undo.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={note} className="library-removed">
      <p>{fillText(say("removal.done"), { title })}</p>
      <Button
        ref={undo}
        onClick={() => {
          const bookId = undoRemoval();
          if (bookId === undefined) return;
          onUndo(bookId, () => {
            carryCover("back", () => coverOnShelf(bookId));
          });
        }}
      >
        {say("removal.undo")}
      </Button>
    </div>
  );
}
