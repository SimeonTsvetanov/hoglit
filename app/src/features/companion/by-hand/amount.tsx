// How long it was: a line to drag, a book that grows with it, and the usual amounts at one touch.
import { HAND_MINUTES } from "@app/core/sessions";
import type { ReactNode } from "react";
import { Slider } from "../../../shell/look/index.ts";
import { useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import { GrowingBook } from "./growing-book.tsx";

/** The amounts at one touch: a stop of the bus, a coffee, an evening. */
const USUAL = [15, 30, 60, 120] as const;
const { least, most, step } = HAND_MINUTES;

interface AmountProps {
  readonly minutes: number;
  readonly onChange: (minutes: number) => void;
}

/** The amount in large letters, the book that grows with it, a line to drag, and the usual amounts at one touch. */
export function Amount({ minutes, onChange }: AmountProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const text = writeMinutes(minutes, language);
  return (
    <div className="by-hand-amount">
      <strong aria-hidden="true">{text}</strong>
      <GrowingBook share={(minutes - least) / (most - least)} />
      <Slider
        label={say("amount")}
        valueText={text}
        max={most - least} // the line begins at 0, and the amounts with the least one
        step={step}
        value={minutes - least}
        onHold={(at) => {
          if (at !== undefined) onChange(at + least);
        }}
        onMove={(at) => {
          onChange(at + least);
        }}
      />
      <div className="by-hand-usual">
        {USUAL.map((usual) => (
          <button
            key={usual}
            type="button"
            aria-pressed={usual === minutes}
            onClick={() => {
              onChange(usual);
            }}
          >
            {writeMinutes(usual, language)}
          </button>
        ))}
      </div>
    </div>
  );
}
