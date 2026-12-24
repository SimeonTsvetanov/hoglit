// The line of the chapter: a finger drags it, and the arrow keys move it.
import {
  type ChangeEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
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
export function ChapterLine({
  passed,
  length,
  inWords,
  onHold,
  onMove,
}: ChapterLineProps): ReactNode {
  const say = useWords(playerWords);
  const line = useRef<HTMLInputElement>(null);
  const hold = useHandle(line, { onHold, onMove });
  useEffect(() => {
    line.current?.style.setProperty(
      "--line-passed",
      `${String((passed * 100) / Math.max(1, length))}%`,
    );
  }, [passed, length]);
  return (
    <input
      ref={line}
      className="player-line"
      type="range"
      min={0}
      max={Math.max(1, Math.ceil(length))}
      step={LINE_STEP}
      value={passed}
      aria-label={say("line")}
      aria-valuetext={fillText(say("line.value"), {
        passed: inWords(passed),
        whole: inWords(length),
      })}
      onChange={hold}
    />
  );
}

/** Tells a handle that is held from one that was let go. Returns what the line does for every movement. */
function useHandle(
  line: RefObject<HTMLInputElement | null>,
  { onHold, onMove }: Pick<ChapterLineProps, "onHold" | "onMove">,
): (event: ChangeEvent<HTMLInputElement>) => void {
  const [held, setHeld] = useState<number>();
  const letGo = useEffectEvent(() => {
    if (held === undefined) return;
    setHeld(undefined);
    onHold(undefined);
    onMove(held);
  });
  useEffect(() => {
    // The browser's own event and not that of React, which has this name for every movement: this one comes when the finger
    // lets go, and after each key.
    const input = line.current;
    input?.addEventListener("change", letGo);
    return () => {
      input?.removeEventListener("change", letGo);
    };
  }, [line]);
  return ({ target }) => {
    setHeld(target.valueAsNumber);
    onHold(target.valueAsNumber);
  };
}
