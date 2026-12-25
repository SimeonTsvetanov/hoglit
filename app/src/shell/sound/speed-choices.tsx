// How fast a voice speaks. Its pitch stays.
import { SPEEDS } from "@app/engines/player";
import type { ReactNode } from "react";
import { IconButton, Segments } from "../look/index.ts";
import { useLanguage, useWords } from "../words/index.ts";
import { soundWords } from "./words.ts";
import { writeSpeed } from "./write-speed.ts";

/** Slower, on the sheet of `Icon`. */
const MINUS = "M6 12h12";
/** The speeds that one press gives. No more of them than stand beside each other on a phone. */
const USUAL_SPEEDS: readonly number[] = [0.75, 1, 1.25, 1.5, 2];
/** How far the buttons with minus and plus go. */
const STEP = 0.05;

interface SpeedChoicesProps {
  readonly speed: number;
  /** Hears the new speed, which can lie outside of `SPEEDS` by a step. */
  readonly onChange: (speed: number) => void;
}

/** Offers the usual speeds, and every one between them in small steps. */
export function SpeedChoices({ speed, onChange }: SpeedChoicesProps): ReactNode {
  const say = useWords(soundWords);
  const [language] = useLanguage();
  // Rounded, because 1.1 + 0.05 is not quite 1.15 in a computer.
  const change = (by: number): void => {
    onChange(Math.round((speed + by) * 100) / 100);
  };
  return (
    <div className="sound-choices">
      <div className="sound-steps" role="group" aria-label={say("speed")}>
        <IconButton
          icon={MINUS}
          label={say("speed.slower")}
          aria-disabled={speed <= SPEEDS.least}
          onClick={() => {
            change(-STEP);
          }}
        />
        {/* A screen reader says the new speed after a press, because the focus stays on the button. */}
        <span className="sound-steps-value" role="status">
          {writeSpeed(speed, language)}
        </span>
        <IconButton
          icon="add"
          label={say("speed.faster")}
          aria-disabled={speed >= SPEEDS.most}
          onClick={() => {
            change(STEP);
          }}
        />
      </div>
      <Segments
        label={say("speed")}
        choices={USUAL_SPEEDS.map((usual) => ({ value: usual, text: writeSpeed(usual, language) }))}
        chosen={speed}
        onChoose={onChange}
      />
    </div>
  );
}
