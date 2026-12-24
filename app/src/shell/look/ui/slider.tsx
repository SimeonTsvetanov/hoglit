// A line with a handle: a finger drags it, and the arrow keys move it. Its styles are in slider.css.
import {
  type ChangeEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";

interface SliderProps {
  /** What is moved, for a screen reader. */
  readonly label: string;
  /** The value in words, for a screen reader: "3 minutes of 12 minutes". */
  readonly valueText: string;
  /** The line goes from 0 to this. */
  readonly max: number;
  /** How far one press of an arrow key goes. */
  readonly step: number;
  readonly value: number;
  /** Where small marks stand on the line, such as the beginnings of the chapters. */
  readonly marks?: readonly number[];
  /** Hears where the handle is held, and `undefined` when it is let go. Nothing has moved until then. */
  readonly onHold: (value: number | undefined) => void;
  /** Hears where the handle was let go, and each press of a key. */
  readonly onMove: (value: number) => void;
}

/**
 * Draws the line, the part before the handle stronger than the rest.
 *
 * @example
 * <Slider label={say("line")} valueText="…" max={100} step={1} value={percent} onHold={setHeld} onMove={goTo} />
 */
export function Slider({
  label,
  valueText,
  max,
  step,
  value,
  marks,
  onHold,
  onMove,
}: SliderProps): ReactNode {
  const input = useRef<HTMLInputElement>(null);
  const hold = useHandle(input, { onHold, onMove });
  const whole = Math.max(max, Number.MIN_VALUE);
  const share = (at: number): string => ((Math.min(at, whole) * 100) / whole).toFixed(2);
  // Not with every step: a book can have hundreds of chapters, and they stay where they are.
  const drawnMarks = useMemo(
    () => marks?.map((at) => `M${((at * 100) / whole).toFixed(2)} 0V8`).join(""),
    [marks, whole],
  );
  return (
    <span className="slider">
      <svg className="slider-line" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden>
        <path className="slider-whole" d="M0 4H100" />
        {drawnMarks && <path className="slider-marks" d={drawnMarks} />}
        <path className="slider-passed" d={`M0 4H${share(value)}`} />
      </svg>
      <input
        ref={input}
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={hold}
      />
    </span>
  );
}

/** Tells a handle that is held from one that was let go. Returns what the line does for every movement. */
function useHandle(
  line: RefObject<HTMLInputElement | null>,
  { onHold, onMove }: Pick<SliderProps, "onHold" | "onMove">,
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
