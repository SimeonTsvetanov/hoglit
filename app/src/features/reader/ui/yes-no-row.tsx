// A line of the sheet "Text" with a question that has two answers, such as whether the style of the book is used.
import { type ReactNode, useId } from "react";
import { Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type ReaderKey, readerWords } from "../words.ts";

interface YesNoRowProps {
  /** The question. */
  readonly name: ReaderKey;
  /** The word for yes, and the one for no. */
  readonly answers: readonly [on: ReaderKey, off: ReaderKey];
  readonly isOn: boolean;
  readonly onChoose: (isOn: boolean) => void;
}

/** Asks the question, with a button for each answer. */
export function YesNoRow({ name, answers: [on, off], isOn, onChoose }: YesNoRowProps): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  return (
    <div className="reader-row">
      <span id={nameId} className="reader-row-name">
        {say(name)}
      </span>
      <div className="reader-row-buttons">
        <Segments
          labelledBy={nameId}
          choices={[true, false].map((answer) => ({
            value: answer,
            text: say(answer ? on : off),
          }))}
          chosen={isOn}
          onChoose={onChoose}
        />
      </div>
    </div>
  );
}
