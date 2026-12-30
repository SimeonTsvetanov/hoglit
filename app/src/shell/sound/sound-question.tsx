// One question about the sound with a few short answers beside each other. Its styles are in choices.css.
import type { ReactNode } from "react";
import { type Segment, Segments } from "../look/index.ts";

interface SoundQuestionProps<Value> {
  readonly title: string;
  /** What the answers do, in a sentence below them. */
  readonly explained: string;
  readonly choices: readonly Segment<Value>[];
  readonly chosen: Value;
  readonly onChoose: (value: Value) => void;
}

/** Draws it. Several of them stand in a box with the class `sound-choices`. */
export function SoundQuestion<Value>({
  title,
  explained,
  ...strip
}: SoundQuestionProps<Value>): ReactNode {
  return (
    <div className="sound-choice-lines">
      {/* The strip says it to a screen reader. */}
      <p className="sound-choice-title" aria-hidden="true">
        {title}
      </p>
      <Segments label={title} {...strip} />
      <p className="sound-explained">{explained}</p>
    </div>
  );
}
