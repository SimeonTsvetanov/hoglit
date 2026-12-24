// The line of the sheet "Text" that keeps the style of the book or puts it aside.
import { type ReactNode, useId } from "react";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { readerWords } from "../words.ts";

interface YesNoRowProps {
  readonly isOn: boolean;
  readonly onChoose: (isOn: boolean) => void;
}

/** Asks whether the styles of the book are used, with a button for each answer. */
export function YesNoRow({ isOn, onChoose }: YesNoRowProps): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  return (
    <div className="reader-row" role="group" aria-labelledby={nameId}>
      <span id={nameId} className="reader-row-name">
        {say("text.ownStyle")}
      </span>
      <div className="reader-row-buttons">
        {[true, false].map((answer) => (
          <Button
            key={String(answer)}
            aria-pressed={answer === isOn}
            onClick={() => {
              onChoose(answer);
            }}
          >
            {say(answer ? "ownStyle.on" : "ownStyle.off")}
          </Button>
        ))}
      </div>
    </div>
  );
}
