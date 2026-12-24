// What becomes of the files that the reader hands over: the progress first, then one answer for each.
import { type ReactNode, useId } from "react";
import type { ImportAnswer } from "../../../shell/import/index.ts";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button, IconButton } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { ImportView } from "../book-import.ts";
import { libraryWords } from "../words.ts";
import "./import-panel.css";

/** The animation of `import-panel.css` that takes the answers away. */
const LEAVING = "library-leave";

interface ImportPanelProps {
  readonly view: ImportView;
  readonly onStop: () => void;
  /** The reader has pressed Close. The panel takes the button with it, so the focus needs another place. */
  readonly onClose: () => void;
  /** The reader wants to see a book that was there already. */
  readonly onShow: (bookId: string) => void;
  /** The panel has left by itself. */
  readonly onLeave: () => void;
}

/**
 * Empty until files are handed over; then the progress, then the answers. When every file has become a new book, it leaves by
 * itself.
 */
export function ImportPanel({
  view,
  onStop,
  onClose,
  onShow,
  onLeave,
}: ImportPanelProps): ReactNode {
  const say = useWords(libraryWords);
  const titleId = useId();
  const isShown = view.state !== "none";
  const isDone = view.state === "done";
  const leaves =
    isDone && view.unanswered === 0 && view.answers.every(({ outcome }) => outcome === "added");
  return (
    // Always there, and empty most of the time: a screen reader only speaks of what changes in a place it knows already.
    // Not atomic: with every new file it would say the heading and the button again.
    <div role="status" aria-atomic="false">
      {isShown && (
        <section
          className={`library-import${leaves ? " library-import--leaves" : ""}`}
          aria-labelledby={titleId}
          onAnimationEnd={({ animationName }) => {
            // A small book can be there before the panel has risen, and then that animation ends here too.
            if (leaves && animationName === LEAVING) onLeave();
          }}
        >
          <div className="library-import-head">
            <h2 id={titleId} className="library-import-title">
              {say("import.title")}
            </h2>
            {/* One button for both, so that whoever has just pressed Stop still has the focus on it. */}
            <IconButton
              icon="close"
              label={say(isDone ? "import.close" : "import.stop")}
              aria-disabled={view.state === "running" && view.isStopping}
              onClick={isDone ? onClose : onStop}
            />
          </div>
          {isDone ? <Answers {...view} onShow={onShow} /> : <Progress {...view} />}
        </section>
      )}
    </div>
  );
}

function Progress({
  progress,
  isStopping,
}: Extract<ImportView, { readonly state: "running" }>): ReactNode {
  const say = useWords(libraryWords);
  if (progress === undefined) {
    return <p>{say(isStopping ? "import.stopping" : "import.waiting")}</p>;
  }
  const { name, number, count } = progress;
  const values = { name, number: String(number), count: String(count) };
  return (
    <>
      <p>{fillText(say("import.progress"), values)}</p>
      {/* What is done, and not what is under way: the line is full only when it is true. */}
      <progress className="library-import-line" value={number - 1} max={count} aria-hidden="true" />
      {isStopping && <p>{say("import.stopping")}</p>}
    </>
  );
}

/** What asks for something stands first: among twenty new books nobody finds the one that did not come. */
const RANK: Readonly<Record<ImportAnswer["outcome"], number>> = {
  refused: 0,
  alreadyThere: 1,
  added: 2,
};

type AnswersProps = Pick<ImportPanelProps, "onShow"> &
  Extract<ImportView, { readonly state: "done" }>;

function Answers({ answers, unanswered, onShow }: AnswersProps): ReactNode {
  const say = useWords(libraryWords);
  const inOrder = answers
    // Two files can have one name, so only its number tells one answer from the other.
    .map((answer, index) => ({ answer, index }))
    .toSorted((one, other) => RANK[one.answer.outcome] - RANK[other.answer.outcome]);
  return (
    <>
      {unanswered > 0 && <p>{fillText(say("import.unanswered"), { count: String(unanswered) })}</p>}
      <ul className="library-answers">
        {inOrder.map(({ answer, index }) => (
          <li key={index} className="library-answer">
            {answer.name !== "" && <p className="library-answer-name">{answer.name}</p>}
            <Answer answer={answer} onShow={onShow} />
          </li>
        ))}
      </ul>
    </>
  );
}

interface AnswerProps extends Pick<ImportPanelProps, "onShow"> {
  readonly answer: ImportAnswer;
}

function Answer({ answer, onShow }: AnswerProps): ReactNode {
  const say = useWords(libraryWords);
  if (answer.outcome === "refused") return <FailureNote failure={answer.error} isInStatus />;
  if (answer.outcome === "added") return <p>{say("import.added")}</p>;
  return (
    <>
      <p>{say("import.alreadyThere")}</p>
      <Button
        onClick={() => {
          onShow(answer.bookId);
        }}
      >
        {say("import.show")}
      </Button>
    </>
  );
}
