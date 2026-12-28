// The day as it stands beside the hedgehog on the shelf, in the menu, in its room and on its screen: a heart with a bar that is
// empty in the morning and full with the goal, how much that is, and how the hedgehog feels.
import { type Mood, STEP_MINUTES } from "@app/core/companion";
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { fillText, useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { FOOTPRINT } from "../footprint.ts";
import type { Today } from "../today.ts";
import { companionWords } from "../words.ts";
import "./day-bar.css";

const MOOD_WORDS = {
  proud: "mood.proud",
  lively: "mood.lively",
  hungry: "mood.hungry",
  asleep: "mood.asleep",
  curled: "mood.curled",
} as const satisfies Readonly<Record<Mood, string>>;

interface DayBarProps {
  readonly today: Today;
  /** With "today" behind the minutes, where nothing else says of which day they are. */
  readonly saysToday?: boolean;
}

const percent = (share: number): string => `${String(share * 100)}%`;
/** Tells whether the step of a day is made. */
export const hasStep = ({ minutes }: Pick<Today, "minutes">): boolean => minutes >= STEP_MINUTES;

/**
 * Shows how much of the goal is read, as a bar and in minutes.
 *
 * The heart and what is read of the bar are boxes around their drawings, and what moves them moves the boxes (hero.css, and
 * play-goal.ts of the feasts): a phone moves a box as a finished picture, and a drawing it would draw anew in every frame
 * (docs/DECISIONS.md, 2026-12-28).
 */
export function DayBar({ today, saysToday = false }: DayBarProps): ReactNode {
  const say = useWords(companionWords);
  const amount = useAmount(today);
  return (
    <span className="companion-day" data-full={today.share === 1 || undefined}>
      <span className="companion-day-heart">
        <Icon name="heart" />
      </span>
      <span className="companion-day-bar" aria-hidden="true">
        <span className="companion-day-read">
          <svg>
            <rect width={percent(today.share)} height="100%" />
          </svg>
        </span>
        {/* Where the step of the day is made. A smaller goal ends before it. */}
        {today.goal > STEP_MINUTES && (
          <svg>
            <svg x={percent(STEP_MINUTES / today.goal)} y="50%" overflow="visible">
              <path
                className="companion-day-step"
                data-made={hasStep(today) || undefined}
                transform="translate(-6.5 -7) scale(.95)"
                d={FOOTPRINT}
              />
            </svg>
          </svg>
        )}
      </span>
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

/** Returns a function that says whether the step of a day is made, or how much reading is still missing. */
export function useSayStep(): (today: Pick<Today, "minutes">) => string {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  return (today) =>
    hasStep(today)
      ? say("step.made")
      : fillText(say("step.left"), {
          time: writeMinutes(STEP_MINUTES - today.minutes, language),
        });
}

/** The day on the screen of the hedgehog: the bar, how the hedgehog feels, and the step of today. */
export function DayLine({ today }: { readonly today: Today }): ReactNode {
  return (
    <div className="companion-day-line">
      <DayBar today={today} saysToday />
      <p>{useMoodWords(today)}</p>
      <p>{useSayStep()(today)}</p>
    </div>
  );
}
