// The hour at which it began: the sun goes over the sea with the finger, and after sunset the moon.
import type { ReactNode } from "react";
import { Button, IconButton, Slider } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import { LAST_START, type Start, START_STEP } from "./chosen-start.ts";
import { LESS_ICON } from "./drawings.ts";
import { HourSky } from "./hour-sky.tsx";
import { useDayName, writeSpan } from "./write-when.ts";
import "./hour-view.css";

/** The thirds of the day: where the marks stand on the line. */
const MARKS = [6, 12, 18].map((hour) => hour * 60);

interface HourViewProps {
  readonly start: Start;
  readonly minutes: number;
  readonly today: string;
  /** Hears each movement. A beginning that is too late is moved back by whoever keeps it. */
  readonly onChange: (start: Start) => void;
  readonly onDone: () => void;
}

/** Draws the hours from when to when, the sky of that moment and the line that moves both. */
export function HourView(props: HourViewProps): ReactNode {
  const { start, minutes, today, onChange, onDone } = props;
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const nameDay = useDayName(today);
  const { day, minute } = start;
  const moveTo = (next: number): void => {
    onChange({ day, minute: next });
  };
  const step = writeMinutes(START_STEP, language);
  const text = writeSpan(minute, minutes, language);
  return (
    <div className="hand-hour">
      <div className="hand-hour-span">
        <IconButton
          icon={LESS_ICON}
          label={fillText(say("hour.earlier"), { time: step })}
          disabled={minute === 0}
          onClick={() => {
            moveTo(minute - START_STEP);
          }}
        />
        <p>
          {nameDay(day)} <strong>{text}</strong>
        </p>
        <IconButton
          icon="add"
          label={fillText(say("hour.later"), { time: step })}
          disabled={minute === LAST_START}
          onClick={() => {
            moveTo(minute + START_STEP);
          }}
        />
      </div>
      <HourSky day={day} minute={minute} share={minute / LAST_START} />
      <Slider
        label={say("hour.title")}
        valueText={text}
        max={LAST_START}
        step={START_STEP}
        value={minute}
        marks={MARKS}
        onHold={(held) => {
          if (held !== undefined) moveTo(held);
        }}
        onMove={moveTo}
      />
      <Button kind="main" onClick={onDone}>
        {say("done")}
      </Button>
    </div>
  );
}
