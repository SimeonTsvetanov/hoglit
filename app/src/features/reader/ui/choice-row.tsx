// A line of settings of which one of a few answers holds, in one strip.
import { type ReactNode, useId } from "react";
import { Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { type ReaderKey, readerWords } from "../words.ts";
import "./choice-row.css";

interface ChoiceRowProps<Value> {
  readonly name: ReaderKey;
  /** What it means, in one quiet line below the name. */
  readonly note?: ReaderKey | undefined;
  readonly choices: readonly { readonly value: Value; readonly name: ReaderKey }[];
  readonly chosen: Value;
  readonly onChoose: (value: Value) => void;
}

/** Shows the name of the line and its answers. */
export function ChoiceRow<Value>({
  name,
  note,
  choices,
  chosen,
  onChoose,
}: ChoiceRowProps<Value>): ReactNode {
  const say = useWords(readerWords);
  const nameId = useId();
  return (
    <div className="reader-choice">
      <span id={nameId} className="reader-row-name">
        {say(name)}
      </span>
      {note && <span className="reader-choice-note">{say(note)}</span>}
      <Segments
        labelledBy={nameId}
        choices={choices.map((choice) => ({ value: choice.value, text: say(choice.name) }))}
        chosen={chosen}
        onChoose={onChoose}
      />
    </div>
  );
}
