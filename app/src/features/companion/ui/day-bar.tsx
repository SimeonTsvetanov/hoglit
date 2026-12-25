// The day as it stands beside the hedgehog on the shelf, in the menu, in its room and on its screen: a heart with a bar that is
// empty in the morning and full with the goal, how much that is, and how the hedgehog feels.
import type { Mood } from "@app/core/companion";
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import type { Today } from "../today.ts";
import { companionWords } from "../words.ts";
import "./day-bar.css";

const MOOD_WORDS = {
  proud: "mood.proud",
  lively: "mood.lively",
  hungry: "mood.hungry",
  asleep: "mood.asleep",
} as const satisfies Readonly<Record<Mood, string>>;

interface DayBarProps {
  readonly today: Today;
  /** With "today" behind the minutes, where nothing else says of which day they are. */
  readonly saysToday?: boolean;
}

/** Shows how much of the goal is read, as a bar and in minutes. */
export function DayBar({ today, saysToday = false }: DayBarProps): ReactNode {
  const say = useWords(companionWords);
  const amount = useAmount(today);
  return (
    <span className="companion-day" data-full={today.share === 1 || undefined}>
      <Icon name="heart" />
      <svg
        className="companion-day-bar"
        viewBox="0 0 100 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect className="companion-day-read" width={today.share * 100} height="1" />
      </svg>
      <span className="companion-day-amount">
        {saysToday ? fillText(say("day.today"), { amount }) : amount}
      </span>
    </span>
  );
}

/** Returns "12 of 30 min", or only what was read once that is more than the goal. */
export function useAmount({ minutes, goal }: Pick<Today, "minutes" | "goal">): string {
  const say = useWords(companionWords);
  return fillText(say(minutes > goal ? "day.over" : "day.of"), {
    minutes: String(minutes),
    goal: String(goal),
  });
}

/** Returns how the hedgehog feels, in a sentence. */
export function useMoodWords({ mood }: Pick<Today, "mood">): string {
  return useWords(companionWords)(MOOD_WORDS[mood]);
}

/** The day on the screen of the hedgehog: the bar, and below it how the hedgehog feels. */
export function DayLine({ today }: { readonly today: Today }): ReactNode {
  return (
    <div className="companion-day-line">
      <DayBar today={today} saysToday />
      <p>{useMoodWords(today)}</p>
    </div>
  );
}
