// The two short forms of an import: the slim line while books come, and the note when all of them are there.
import type { ReactNode } from "react";
import { Icon, IconButton } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import type { ImportView } from "../book-import.ts";
import { libraryWords } from "../words.ts";
import "./import-line.css";

type AddingLineProps = Pick<
  Extract<ImportView, { readonly state: "running" }>,
  "progress" | "isStopping"
> & { readonly onStop: () => void };

/** Says which book is on its way, and lets the reader stop after it. */
export function AddingLine({ progress, isStopping, onStop }: AddingLineProps): ReactNode {
  const say = useWords(libraryWords);
  const { number, count } = progress ?? { number: 1, count: 1 };
  const words =
    count === 1
      ? say("import.one")
      : fillText(say("import.progress"), { number: String(number), count: String(count) });
  return (
    <div className="library-adding">
      <p>{isStopping ? say("import.stopping") : words}</p>
      <IconButton
        icon="close"
        label={say("import.stop")}
        aria-disabled={isStopping}
        onClick={onStop}
      />
      {/* What is done, and not what is under way: the line is full only when it is true. */}
      <progress
        className="library-adding-bar"
        value={count === 1 ? undefined : number - 1}
        max={count}
        aria-hidden="true"
      />
    </div>
  );
}

interface AddedNoteProps {
  readonly count: number;
  /** The reader has stopped the rest. */
  readonly wasStopped: boolean;
  readonly onLeave: () => void;
}

/** Says how many books are new, and goes by itself. */
export function AddedNote({ count, wasStopped, onLeave }: AddedNoteProps): ReactNode {
  const say = useWords(libraryWords);
  const sayCount = useSayCount(libraryWords);
  const sentences = [
    ...(wasStopped ? [say("import.stopped")] : []),
    ...(count > 0 ? [sayCount("import.added", count)] : []),
  ];
  return (
    <div
      className="library-added"
      onAnimationEnd={({ animationName }) => {
        if (animationName === "library-leave") onLeave();
      }}
    >
      {count > 0 && <Icon name="tick" />}
      <p>{sentences.join(" ")}</p>
    </div>
  );
}
