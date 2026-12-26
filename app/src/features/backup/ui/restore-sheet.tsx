// The sheet that brings a backup back: the file, what is in it and what will happen, and then how it goes.
import type { ReactNode } from "react";
import { closeScreen, FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useSayCount,
  useWords,
  writeDay,
} from "../../../shell/words/index.ts";
import { dayOf } from "../day-of.ts";
import type { GivenBackup } from "../restore-backup.ts";
import { type RestoreStep, useRestore } from "../use-restore.ts";
import { backupWords } from "../words.ts";
import { ProgressLine } from "./progress-line.tsx";
import "./backup.css";

/** Leads through it. */
export function RestoreSheet({ context }: PartProps): ReactNode {
  const say = useWords(backupWords);
  const { step, choose, start } = useRestore(context);
  return (
    <Sheet title={say("restore")} isTall>
      <div className="backup-sheet">
        {step.at === "choose" && (
          <>
            <p>{say("choose.text")}</p>
            {step.failure && <FailureNote failure={step.failure} />}
            <Button kind="main" onClick={() => void choose()}>
              {say("choose")}
            </Button>
          </>
        )}
        {step.at === "ask" && (
          <Ask step={step} onChoose={() => void choose()} onStart={() => void start(step.given)} />
        )}
        {/* Always there: a screen reader only speaks of what changes in a place that it knows already. */}
        <div role="status" className="backup-status">
          <HowItGoes step={step} />
        </div>
        {step.at === "done" && (
          <Button
            kind="main"
            onClick={() => {
              closeScreen("sheet.restore"); // and with it the app begins anew
            }}
          >
            {say("open")}
          </Button>
        )}
      </div>
    </Sheet>
  );
}

interface AskProps {
  readonly step: Extract<RestoreStep, { readonly at: "ask" }>;
  readonly onChoose: () => void;
  readonly onStart: () => void;
}

/** What is in the file, and what will happen to what is here. */
function Ask({ step: { given, failure }, onChoose, onStart }: AskProps): ReactNode {
  const say = useWords(backupWords);
  return (
    <>
      <Contents given={given} />
      <p>{say("what")}</p>
      {given.summary.books > 0 && given.summary.booksWithFile === 0 && <p>{say("what.noFiles")}</p>}
      {failure && <FailureNote failure={failure} />}
      <div className="backup-act">
        <Button kind="main" onClick={onStart}>
          {say("start")}
        </Button>
        <Button onClick={onChoose}>{say("chooseOther")}</Button>
      </div>
    </>
  );
}

function Contents({ given: { summary } }: { readonly given: GivenBackup }): ReactNode {
  const say = useWords(backupWords);
  const sayCount = useSayCount(backupWords);
  const [language] = useLanguage();
  const { books, booksWithFile, hours, notes, words } = summary;
  // What there is none of is not named.
  const lines = [
    books > 0 && books === booksWithFile && sayCount("found.whole", books),
    books > booksWithFile &&
      [
        sayCount("found.books", books),
        ...(booksWithFile > 0 ? [sayCount("found.withFile", booksWithFile)] : []),
      ].join(", "),
    hours > 0 && sayCount("found.hours", hours),
    notes > 0 && sayCount("found.notes", notes),
    words > 0 && sayCount("found.words", words),
  ].filter((line) => line !== false);
  return (
    <section className="backup-found">
      <h2>{fillText(say("found"), { day: writeDay(dayOf(summary.madeAt), language, true) })}</h2>
      {lines.length > 0 && (
        <ul>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function HowItGoes({ step }: { readonly step: RestoreStep }): ReactNode {
  const say = useWords(backupWords);
  const sayCount = useSayCount(backupWords);
  if (step.at === "opening") return <p>{say("opening")}</p>;
  if (step.at === "restoring") {
    return (
      <>
        <p>
          <ProgressLine
            begins={say("restoring")}
            goesOn={say("restoring.percent")}
            part={step.part}
          />
        </p>
        <p>{say("stay")}</p>
      </>
    );
  }
  if (step.at !== "done") return null;
  return (
    <>
      <p>{say("done")}</p>
      {step.damaged > 0 && <p>{sayCount("done.damaged", step.damaged)}</p>}
    </>
  );
}
