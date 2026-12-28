// The two short forms of an import: the slim line while books come, and the note when all of them are there.
import type { ReactNode } from "react";
import { SlotParts, usePassingNote } from "../../../shell/layers/index.ts";
import { Icon, IconButton } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useSayPercent, useWords } from "../../../shell/words/index.ts";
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
  const sayPercent = useSayPercent();
  const { number, count, part } = progress ?? { number: 1, count: 1, part: 0 };
  const words =
    count === 1
      ? say("import.one")
      : fillText(say("import.progress"), { number: String(number), count: String(count) });
  return (
    <div className="library-adding">
      <SlotParts slot="shelf.bringing" />
      <p>{isStopping ? say("import.stopping") : words}</p>
      {/* Not for a voice: this line is told whenever it changes, and that would be all the time. */}
      {part > 0 && (
        <span className="library-adding-part" aria-hidden="true">
          {sayPercent(part)}
        </span>
      )}
      <IconButton
        icon="close"
        label={say("import.stop")}
        aria-disabled={isStopping}
        onClick={onStop}
      />
      {/* Until something of it is there, nobody knows how long it takes. */}
      <progress
        className="library-adding-bar"
        value={part === 0 ? undefined : part}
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

/** How long it says so: one short line. */
const ADDED_STAYS_MS = 2500;

/** Says how many books are new, and goes by itself, or with a touch anywhere else. */
export function AddedNote({ count, wasStopped, onLeave }: AddedNoteProps): ReactNode {
  const say = useWords(libraryWords);
  const sayCount = useSayCount(libraryWords);
  const sentences = [
    ...(wasStopped ? [say("import.stopped")] : []),
    ...(count > 0 ? [sayCount("import.added", count)] : []),
  ];
  const note = usePassingNote<HTMLDivElement>(onLeave, ADDED_STAYS_MS);
  return (
    <div ref={note} className="library-added">
      {count > 0 && <Icon name="tick" />}
      <p>{sentences.join(" ")}</p>
    </div>
  );
}
