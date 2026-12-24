// A line of settings of which one of a few answers holds, each with its own button.
import { type ReactNode, useId } from "react";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type ReaderKey, readerWords } from "../words.ts";

interface ChoiceRowProps<Value> {
  readonly name: ReaderKey;
  readonly choices: readonly { readonly value: Value; readonly name: ReaderKey }[];
  readonly chosen: Value;
  readonly onChoose: (value: Value) => void;
}

/** Shows the name of the line and its answers. */
export function ChoiceRow<Value>({
  name,
  choices,
  chosen,
  onChoose,
}: ChoiceRowProps<Value>): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  return (
    <div className="reader-choice" role="group" aria-labelledby={nameId}>
      <span id={nameId} className="reader-row-name">
        {say(name)}
      </span>
      <div className="reader-choice-buttons">
        {choices.map((choice) => (
          <Button
            key={choice.name}
            aria-pressed={choice.value === chosen}
            onClick={() => {
              onChoose(choice.value);
            }}
          >
            {say(choice.name)}
          </Button>
        ))}
      </div>
    </div>
  );
}
