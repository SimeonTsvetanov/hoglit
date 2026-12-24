// What the reader hears when the app has not opened a book by itself, because the last time it ended while opening it.
import type { ReactNode } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { openScreen } from "../address.ts";
import type { HeldBackScreen } from "../feature.ts";
import { layersWords } from "../words.ts";
import { type NotePlace, QuietNote } from "./quiet-note.tsx";

interface HeldBackNoteProps extends NotePlace {
  readonly heldBack: HeldBackScreen | undefined;
  readonly onClose: () => void;
}

/** Names the book and lets the reader try again. That opens a screen, and with it the note goes. */
export function HeldBackNote({ heldBack, onClose, ...frame }: HeldBackNoteProps): ReactNode {
  const say = useWords(layersWords);
  const title = heldBack?.title;
  return (
    <QuietNote {...frame} isShown={heldBack !== undefined}>
      {heldBack && (
        <>
          <p>
            {title === undefined
              ? say("unnamedBookHeldBack")
              : say("bookHeldBack").replace("{title}", () => title)}
          </p>
          <div className="layers-note-line">
            <Button
              onClick={() => {
                openScreen(heldBack.name, { bookId: heldBack.bookId });
              }}
            >
              {say("tryAgain")}
            </Button>
            <Button
              onClick={() => {
                frame.returnFocus(); // as in missing-book-note.tsx
                onClose();
              }}
            >
              {say("close")}
            </Button>
          </div>
        </>
      )}
    </QuietNote>
  );
}
