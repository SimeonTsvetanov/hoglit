// What one dictionary says of a word. Its text comes as lines (`engine.dictionary`), never as the markup of the dictionary.
import type { Line } from "@app/engines/dictionary";
import type { ReactNode } from "react";
import type { Answer } from "../look-up.ts";

/** Two words can be written alike, and two lines too, so each is known by its number. No answer ever changes its order. */
const numbered = <Value,>(list: readonly Value[]): readonly (readonly [string, Value])[] =>
  list.map((value, index) => [String(index), value]);

interface MeaningsProps {
  readonly answer: Answer;
  /** The word that stands above, on the sheet. */
  readonly word: string;
}

/** Draws it, with the name of the dictionary below. The word of the dictionary is named when it is not that of the sheet. */
export function Meanings({ answer, word }: MeaningsProps): ReactNode {
  return (
    <section className="lookup-answer">
      {numbered(answer.meanings).map(([number, { headword, lines }]) => (
        <div key={number} className="lookup-meaning">
          {(answer.meanings.length > 1 || headword !== word) && <h2>{headword}</h2>}
          {numbered(lines).map(([at, line]) => (
            <TextLine key={at} line={line} />
          ))}
        </div>
      ))}
      <p className="lookup-source">{answer.dictionary.name}</p>
    </section>
  );
}

function TextLine({ line }: { readonly line: Line }): ReactNode {
  return (
    <p>
      {numbered(line).map(([at, { text, tone }]) => (
        <span key={at} data-tone={tone}>
          {text}
        </span>
      ))}
    </p>
  );
}
