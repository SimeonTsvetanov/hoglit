// What the shelf says once every file that was handed over has its answer: a note when all is well, or a card with one answer for each
// that did not become a new book. Fetched with the first answer (import-panel.tsx).
import { type ReactNode, useId } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import type { ImportView } from "../book-import.ts";
import { describeOutcome, type ImportOutcome } from "../import-outcome.ts";
import { libraryWords } from "../words.ts";
import { AddedNote } from "./import-line.tsx";
import "./import-answers.css";

/** What the answers need of the shelf. */
export interface ImportAnswersProps {
  readonly view: Extract<ImportView, { readonly state: "done" }>;
  /** What a book on the shelf is called: the name of its file says less. */
  readonly titleOf: (bookId: string) => string | undefined;
  /** The reader has pressed Close. The card takes the button with it, so the focus needs another place. */
  readonly onClose: () => void;
  /** The reader wants to see a book that was there already. */
  readonly onShow: (bookId: string) => void;
  /** The note has left by itself. */
  readonly onLeave: () => void;
}

/** Shows the note or the card. */
export function ImportAnswers({ view, onLeave, ...card }: ImportAnswersProps): ReactNode {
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

type CardProps = ImportOutcome & Pick<ImportAnswersProps, "titleOf" | "onClose" | "onShow">;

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

interface AnswerProps extends Pick<ImportAnswersProps, "titleOf" | "onShow"> {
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
