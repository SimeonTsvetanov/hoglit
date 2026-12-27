// A few answers in one strip, of which exactly one holds. Its styles are in segments.css.
import type { ReactNode } from "react";
import { Icon } from "./icon.tsx";

/** One answer. */
export interface Segment<Value> {
  readonly value: Value;
  readonly text: string;
  /** The language of the text, when it is not that of the app. */
  readonly lang?: string;
}

interface SegmentsProps<Value> {
  /** What is asked, for a screen reader: the words themselves, or `labelledBy` the element that shows them. */
  readonly label?: string;
  readonly labelledBy?: string;
  readonly choices: readonly Segment<Value>[];
  readonly chosen: Value;
  readonly onChoose: (value: Value) => void;
  /** `true` for a strip in a corner, beside something else: as narrow as its words, and lower. */
  readonly isSmall?: boolean;
}

/**
 * Draws the strip. Up to four short answers; longer ones go below each other by themselves.
 *
 * @example
 * <Segments label={say("language.title")} choices={LANGUAGES} chosen={language} onChoose={change} />
 */
export function Segments<Value>({
  label,
  labelledBy,
  choices,
  chosen,
  onChoose,
  isSmall = false,
}: SegmentsProps<Value>): ReactNode {
  return (
    <div
      className={isSmall ? "segments segments--small" : "segments"}
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      {choices.map(({ value, text, lang }) => (
        <button
          key={text}
          type="button"
          className="segment"
          lang={lang}
          aria-pressed={value === chosen}
          onClick={() => {
            onChoose(value);
          }}
        >
          {/* Of two answers nobody could tell by the colour alone which one holds. */}
          {value === chosen && <Icon name="tick" />}
          {text}
        </button>
      ))}
    </div>
  );
}
