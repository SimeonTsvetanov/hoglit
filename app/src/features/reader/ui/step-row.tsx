// One line of the sheet "Text" that goes up and down in steps.
import { type ReactNode, useId } from "react";
import { useWords } from "../../../shell/words/index.ts";
import { stepBeside, stepNear, type TextStep } from "../text-steps.ts";
import { type ReaderKey, readerWords } from "../words.ts";

interface StepRowProps {
  readonly name: ReaderKey;
  /** What a screen reader says for the button with the minus. */
  readonly less: ReaderKey;
  readonly more: ReaderKey;
  /** What stands on the two buttons: a minus and a plus, or a small and a large letter. */
  readonly signs?: "steps" | "letters";
  readonly steps: readonly TextStep[];
  readonly value: number;
  readonly onChoose: (value: number) => void;
}

const SIGNS = { steps: { less: "−", more: "+" }, letters: { less: "A", more: "A" } } as const;

/** Shows the name of the step and a button on each way. At the end a button keeps the focus and does nothing. */
export function StepRow({
  name,
  less,
  more,
  signs = "steps",
  steps,
  value,
  onChoose,
}: StepRowProps): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  const now = stepNear(steps, value);
  const buttonTo = (way: "less" | "more"): ReactNode => {
    const next = stepBeside(steps, value, way);
    return (
      <button
        type="button"
        className="reader-step"
        data-way={way}
        aria-label={say(way === "less" ? less : more)}
        aria-disabled={next === undefined}
        onClick={() => {
          if (next !== undefined) onChoose(next.value);
        }}
      >
        <span aria-hidden="true">{SIGNS[signs][way]}</span>
      </button>
    );
  };
  return (
    <div className="reader-row" role="group" aria-labelledby={nameId}>
      <div className="reader-row-text">
        <span id={nameId} className="reader-row-name">
          {say(name)}
        </span>
        {/* A screen reader says the new step after a press, because the focus stays on the button. */}
        <span className="reader-row-value" role="status">
          {now && say(now.name)}
        </span>
      </div>
      <div className="reader-row-buttons">
        <div className="reader-steps" data-signs={signs}>
          {buttonTo("less")}
          {buttonTo("more")}
        </div>
      </div>
    </div>
  );
}
