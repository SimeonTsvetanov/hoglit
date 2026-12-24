// The line of the chapter: a finger drags it, and the arrow keys move it.
import type { ReactNode } from "react";
import { Slider } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { playerWords } from "../words.ts";

/** One press of an arrow key moves so many seconds. */
const LINE_STEP = 5;

/** What the line shows, and what it tells. */
interface ChapterLineProps {
  /** The seconds of the chapter before the place. */
  readonly passed: number;
  /** The seconds of the chapter. */
  readonly length: number;
  /** Writes seconds for somebody who hears them. */
  readonly inWords: (seconds: number) => string;
  /** Hears where the handle is held, and `undefined` when it is let go. The sound stays where it is until then. */
  readonly onHold: (seconds: number | undefined) => void;
  /** Hears where the handle was let go. */
  readonly onMove: (seconds: number) => void;
}

/** Shows how far the chapter is, and lets the listener move it. */
export function ChapterLine({ passed, length, inWords, ...heard }: ChapterLineProps): ReactNode {
  const say = useWords(playerWords);
  return (
    <Slider
      label={say("line")}
      valueText={fillText(say("line.value"), { passed: inWords(passed), whole: inWords(length) })}
      max={Math.max(1, Math.ceil(length))}
      step={LINE_STEP}
      value={passed}
      {...heard}
    />
  );
}
