// The day and the hour as they stand, each a button that opens its own page.
import { type ReactNode, useEffect, useRef } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import type { Start } from "./chosen-start.ts";
import { DAY_ICON, HOUR_ICON } from "./drawings.ts";
import type { Question } from "./use-steps.ts";
import { useDayName, writeSpan } from "./write-when.ts";

interface WhenButtonsProps {
  readonly start: Start;
  readonly minutes: number;
  readonly today: string;
  /** Where the reader comes back from. */
  readonly before: Question | undefined;
  readonly onAsk: (question: "day" | "hour") => void;
}

/** Draws both side by side. */
export function WhenButtons(props: WhenButtonsProps): ReactNode {
  const { start, minutes, today, before, onAsk } = props;
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const nameDay = useDayName(today);
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (before === undefined) return;
    row.current?.querySelector<HTMLElement>(`[data-asks="${before}"]`)?.focus();
  }, [before]);
  const answers = [
    { asks: "day", icon: DAY_ICON, name: say("when.day"), answer: nameDay(start.day) },
    {
      asks: "hour",
      icon: HOUR_ICON,
      name: say("when.hour"),
      answer: writeSpan(start.minute, minutes, language),
    },
  ] as const;
  return (
    <div ref={row} className="by-hand-when">
      {answers.map(({ asks, icon, name, answer }) => (
        <button
          key={asks}
          type="button"
          data-asks={asks}
          onClick={() => {
            onAsk(asks);
          }}
        >
          <Icon name={icon} />
          <span>
            <small>{name}</small> {answer}
          </span>
        </button>
      ))}
    </div>
  );
}
