// What the reader hears when a screen did not open, because its book is not on the shelf or nobody has said which one it is.
import type { ReactNode } from "react";
import { Button } from "../../look/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { QuietNote, type NotePlace } from "./quiet-note.tsx";

interface MissingBookNoteProps extends NotePlace {
  readonly isShown: boolean;
  readonly onClose: () => void;
}

/** Says it in one sentence. Nothing has failed and nothing is lost, so it has no error code. */
export function MissingBookNote({ onClose, ...frame }: MissingBookNoteProps): ReactNode {
  const say = useWords(layersWords);
  return (
    <QuietNote {...frame}>
      <p>{say("bookMissing")}</p>
      <Button
        onClick={() => {
          frame.returnFocus(); // here too: Safari gives a button that is tapped no focus, and takes it from the screen
          onClose();
        }}
      >
        {say("close")}
      </Button>
    </QuietNote>
  );
}
