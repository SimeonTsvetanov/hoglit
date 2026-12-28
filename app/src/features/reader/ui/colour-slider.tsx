// One slider of the picker. It is the browser's own, so arrow keys and a screen reader know it; only its look is ours.
import type { ReactNode } from "react";
import "./colour-slider.css";

interface ColourSliderProps {
  readonly name: string;
  readonly value: number;
  readonly max: number;
  /** What a screen reader says for the value, such as "green" or "40 %". */
  readonly says: string;
  /** Whether that stands beside the name too, for everybody. */
  readonly isValueShown?: boolean;
  /** The colours along the line, each `#rrggbb` or a value of the look. */
  readonly track: readonly string[];
  /** The colour under the thumb. */
  readonly colour: string;
  readonly onChange: (value: number) => void;
}

/** Draws the name of what is changed, and the line on which the thumb slides. */
export function ColourSlider({
  name,
  value,
  max,
  says,
  isValueShown = false,
  track,
  colour,
  onChange,
}: ColourSliderProps): ReactNode {
  const paint = (line: HTMLElement | null): void => {
    line?.style.setProperty("--reader-track", `linear-gradient(to right, ${track.join(", ")})`);
    line?.style.setProperty("--reader-thumb", colour);
  };
  return (
    <label className="reader-slider">
      <span className="reader-row-name">
        {name}
        {/* A screen reader says it with the line and not as a part of its name. */}
        {isValueShown && (
          <span className="reader-slider-value" aria-hidden="true">
            {says}
          </span>
        )}
      </span>
      <input
        ref={paint}
        type="range"
        min={0}
        max={max}
        value={value}
        aria-valuetext={says}
        onChange={({ currentTarget }) => {
          onChange(currentTarget.valueAsNumber);
        }}
      />
    </label>
  );
}
