// What a day holds, below the calendar: how long, and which books.
import type { ReadingRecords } from "@app/core/metrics";
import type { ReactNode } from "react";
import {
  fillText,
  useLanguage,
  useWords,
  writeDay,
  writeSeconds,
} from "../../../shell/words/index.ts";
import { type DayStory, tellDay } from "../periods.ts";
import { statsWords } from "../words.ts";

const LEAST_SECONDS = 60;

interface DayLineProps {
  readonly records: ReadingRecords;
  /** `undefined` while none is chosen. */
  readonly day: string | undefined;
  /** Whether the month has a day that can be tapped. */
  readonly hasDays: boolean;
}

/** Tells the day, or what one can do here. A screen reader hears it when another day is tapped. */
export function DayLine({ records, day, hasDays }: DayLineProps): ReactNode {
  const say = useWords(statsWords);
  if (day === undefined) {
    const nothing = records.sessions.length === 0 ? "calendar.first" : "calendar.empty";
    const hint = hasDays ? "calendar.hint" : nothing;
    return (
      <p className="stats-day-line" aria-live="polite">
        {say(hint)}
      </p>
    );
  }
  const story = tellDay(records, day);
  return (
    <p className="stats-day-line" aria-live="polite">
      <strong>
        <TimeOfDay story={story} />
      </strong>
      {story.titles.length > 0 && <span className="stats-titles">{story.titles.join(", ")}</span>}
    </p>
  );
}

function TimeOfDay({ story: { day, seconds, heardSeconds } }: { readonly story: DayStory }) {
  const say = useWords(statsWords);
  const [language] = useLanguage();
  const values = {
    day: writeDay(day, language),
    time: writeSeconds(seconds, language),
    heard: writeSeconds(heardSeconds, language),
  };
  if (heardSeconds < LEAST_SECONDS) return fillText(say("day.time"), values);
  return fillText(say(heardSeconds < seconds ? "day.heard" : "day.onlyHeard"), values);
}
