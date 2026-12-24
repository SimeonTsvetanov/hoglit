// What becomes of the files that the reader hands over: a line while they come, a note when all is well, and a card with one
// answer for each that did not become a new book.
import { type ReactNode, useId } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import type { ImportView } from "../book-import.ts";
import { describeOutcome, type ImportOutcome } from "../import-outcome.ts";
import { libraryWords } from "../words.ts";
import { AddedNote, AddingLine } from "./import-line.tsx";
import "./import-panel.css";

interface ImportPanelProps {
  readonly view: ImportView;
  /** What a book on the shelf is called: the name of its file says less. */
  readonly titleOf: (bookId: string) => string | undefined;
  readonly onStop: () => void;
  /** The reader has pressed Close. The card takes the button with it, so the focus needs another place. */
  readonly onClose: () => void;
  /** The reader wants to see a book that was there already. */
  readonly onShow: (bookId: string) => void;
  /** The note has left by itself. */
  readonly onLeave: () => void;
}

/** Empty until files are handed over. */
export function ImportPanel({ view, onStop, ...card }: ImportPanelProps): ReactNode {
  return (
    // Always there, and empty most of the time: a screen reader only speaks of what changes in a place it knows already.
    // Not atomic: with every new file it would say the button again.
    <div role="status" aria-atomic="false">
      {view.state === "running" && <AddingLine {...view} onStop={onStop} />}
      {view.state === "done" && <Outcome view={view} {...card} />}
    </div>
  );
}

function Outcome({
  view,
  onLeave,
  ...card
}: Omit<ImportPanelProps, "view" | "onStop"> & {
  readonly view: Extract<ImportView, { readonly state: "done" }>;
}): ReactNode {
  const outcome = describeOutcome(view);
  if (!outcome.isQuiet) return <OutcomeCard {...outcome} {...card} />;
  return (
    <AddedNote
      count={outcome.addedIds.length}
      wasStopped={view.wasStopped && view.unanswered > 0}
      onLeave={onLeave}
    />
  );
}

type CardProps = ImportOutcome & Pick<ImportPanelProps, "titleOf" | "onClose" | "onShow">;

function OutcomeCard({ addedIds, open, unanswered, ...ways }: CardProps): ReactNode {
  const say = useWords(libraryWords);
  const sayCount = useSayCount(libraryWords);
  const titleId = useId();
  const allKnown = unanswered === 0 && open.every(({ outcome }) => outcome === "alreadyThere");
  const heading =
    addedIds.length > 0
      ? sayCount("import.added", addedIds.length)
      : say(allKnown ? "import.alreadyThere" : "import.notAdded");
  return (
    <section className="library-import" aria-labelledby={titleId}>
      <div className="library-import-head">
        <h2 id={titleId} className="library-import-title">
          {heading}
        </h2>
        <IconButton icon="close" label={say("import.close")} onClick={ways.onClose} />
      </div>
      {unanswered > 0 && <p>{fillText(say("import.unanswered"), { count: String(unanswered) })}</p>}
      <ul className="library-answers">
        {open.map((answer, index) => (
          // Two files can have one name, so only its number tells one answer from the other.
          <li key={`${String(index)} ${answer.name}`} className="library-answer">
            <Answer answer={answer} isKnownSaid={allKnown && addedIds.length === 0} {...ways} />
          </li>
        ))}
      </ul>
    </section>
  );
}

interface AnswerProps extends Pick<ImportPanelProps, "titleOf" | "onShow"> {
  readonly answer: ImportOutcome["open"][number];
  /** The heading says already that the book was there. */
  readonly isKnownSaid: boolean;
}

function Answer({ answer, isKnownSaid, titleOf, onShow }: AnswerProps): ReactNode {
  const say = useWords(libraryWords);
  const title = answer.outcome === "alreadyThere" ? titleOf(answer.bookId) : undefined;
  const name = title ?? answer.name;
  return (
    <>
      <div className="library-answer-words">
        {name !== "" && <p className="library-answer-name">{name}</p>}
        {answer.outcome === "refused" && <FailureNote failure={answer.error} isInStatus />}
        {answer.outcome === "alreadyThere" && !isKnownSaid && <p>{say("import.alreadyThere")}</p>}
      </div>
      {answer.outcome === "alreadyThere" && (
        <Button
          onClick={() => {
            onShow(answer.bookId);
          }}
        >
          {say("import.show")}
        </Button>
      )}
    </>
  );
}
