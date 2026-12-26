// What the shelf says after a book was removed: "Undo" for six seconds, or why the book is still there.
import { type ReactNode, useEffect, useRef } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { carryCover } from "../../../shell/motion/index.ts";
import { coverOnShelf } from "../open-book.ts";
import { closeRemovalFailure, endRemoval, undoRemoval, useRemoval } from "../removal.ts";
import { libraryWords } from "../words.ts";
import "./removal-note.css";

interface RemovalNoteProps {
  /** The reader has taken the removal back. Shows the book, and calls `onShown` when it is in its place again. */
  readonly onUndo: (bookId: string, onShown: () => void) => void;
  /** The note goes and takes the button that has the focus with it. */
  readonly onFocusLost: () => void;
}

/** Empty most of the time. */
export function RemovalNote({ onUndo, onFocusLost }: RemovalNoteProps): ReactNode {
  const say = useWords(libraryWords);
  const { undoable, failure } = useRemoval();
  return (
    // Always there: a screen reader only speaks of what changes in a place it knows already.
    <div role="status">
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
        // The key begins the six seconds anew for each book.
        <UndoNote key={undoable.bookId} title={undoable.title} {...{ onUndo, onFocusLost }} />
      )}
    </div>
  );
}

function UndoNote({
  title,
  onUndo,
  onFocusLost,
}: RemovalNoteProps & { readonly title: string }): ReactNode {
  const say = useWords(libraryWords);
  const undo = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The button that was pressed has gone with its book.
    if (document.activeElement === document.body) undo.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      className="library-removed library-removed--leaves"
      onAnimationEnd={({ currentTarget }) => {
        const hadFocus = currentTarget.contains(document.activeElement);
        void endRemoval();
        if (hadFocus) onFocusLost();
      }}
    >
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
