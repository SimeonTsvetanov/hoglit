// The last step: the hedgehog brings the book while it is made, and below it stands then what was done and the way to the file.
import type { Failure } from "@app/core/contracts";
import type { Report, SoundReport } from "@app/engines/convert";
import { filesPort } from "@app/platform/files";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps, WorkScene } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useSayCount, useSayPercent, useWords } from "../../../shell/words/index.ts";
import type { Step } from "../use-converting.ts";
import { sheetWords } from "../words.ts";

type Made = Extract<Step, { readonly at: "done" }>;

interface MakeBookProps extends PartProps {
  readonly step: Extract<Step, { readonly at: "working" | "done" }>;
  readonly onStop: () => void;
  readonly onOther: () => void;
}

/** Shows the scene from the first moment to the last, so that the hedgehog can hold up the book that is ready. */
export function MakeBook({ context, step, onStop, onOther }: MakeBookProps): ReactNode {
  const say = useWords(sheetWords);
  const [isShown, setIsShown] = useState(false);
  const isDone = step.at === "done";
  return (
    <div className="converter">
      <div className="converter-scene">
        <WorkScene
          part={isDone ? 1 : step.part}
          isDone={isDone}
          book={step.book}
          askToWait={say("wait")}
          onShown={() => {
            setIsShown(true);
          }}
        />
      </div>
      {/* Always there: a screen reader only speaks of what changes in a place that it knows already. */}
      <div role="status" className="converter-status" data-over={isDone && isShown}>
        {isDone && isShown ? <Told {...step} /> : <HowFar part={isDone ? 1 : step.part} />}
      </div>
      {isDone && isShown ? (
        <SaveBook context={context} made={step} onOther={onOther} />
      ) : (
        <Button onClick={onStop}>{say("stop")}</Button>
      )}
    </div>
  );
}

/** In steps of ten, or a screen reader would speak without an end. */
function HowFar({ part }: { readonly part: number }): ReactNode {
  const say = useWords(sheetWords);
  const sayPercent = useSayPercent();
  const tens = Math.floor(part * 10) * 10;
  if (tens === 0) return <p>{say("converting")}</p>;
  return <p>{fillText(say("converting.percent"), { percent: sayPercent(tens) })}</p>;
}

function Told({ made: { report }, choice }: Made): ReactNode {
  const say = useWords(sheetWords);
  const isChecked = choice.repairFor !== undefined;
  return (
    <>
      <h2>{say("done")}</h2>
      {report.medium === "audio" && <WhatWasCut {...report} />}
      {report.medium === "text" && isChecked && <WhatWasRepaired {...report} />}
    </>
  );
}

function WhatWasCut({ pieces, cover }: SoundReport): ReactNode {
  const say = useWords(sheetWords);
  const sayCount = useSayCount(sheetWords);
  return (
    <p>
      {[
        ...(pieces > 1 ? [sayCount("done.pieces", pieces)] : []),
        say("done.sound"),
        ...(cover === "repaired" ? [say("done.cover")] : []),
        ...(cover === "drawn" ? [say("done.drawn")] : []),
      ].join(" ")}
    </p>
  );
}

function WhatWasRepaired({ repaired, lost, cover }: Report): ReactNode {
  const say = useWords(sheetWords);
  const sayCount = useSayCount(sheetWords);
  return (
    <p>
      {[
        repaired > 0 ? sayCount("done.repaired", repaired) : say("done.checked"),
        ...(lost > 0 ? [sayCount("done.lost", lost)] : []),
        ...(cover === "drawn" ? [say("done.drawn")] : []),
      ].join(" ")}
    </p>
  );
}

interface SaveBookProps extends PartProps {
  readonly made: Made;
  readonly onOther: () => void;
}

function SaveBook({ context, made: { made, name }, onOther }: SaveBookProps): ReactNode {
  const say = useWords(sheetWords);
  const [saved, setSaved] = useState<"not yet" | "saving" | "saved" | Failure>("not yet");
  const save = async (): Promise<void> => {
    if (saved === "saving") return;
    setSaved("saving");
    const kept = await context.bodyOf(filesPort).save({ name, content: made.file });
    if (!kept.ok) setSaved(kept.error);
    else setSaved(kept.value ? "saved" : "not yet");
  };
  return (
    <>
      {typeof saved === "object" && <FailureNote failure={saved} />}
      <p role="status" className="converter-note converter-name">
        {saved === "saving" && say("saving")}
        {saved === "saved" && fillText(say("saved"), { name })}
        {(saved === "not yet" || typeof saved === "object") && name}
      </p>
      <div className="converter-act">
        <Button kind="main" onClick={() => void save()}>
          {say("save")}
        </Button>
        <Button onClick={onOther}>{say("again")}</Button>
      </div>
    </>
  );
}
