// The level of the hedgehog, its age, and the way to the next level.
import { type Age, ageOf, STEP_MINUTES } from "@app/core/companion";
import type { ReactNode } from "react";
import { fillText, useLanguage, useWords } from "../../../shell/words/index.ts";
import { FOOTPRINT } from "../footprint.ts";
import type { GrowthNow as Growth } from "../next-step.ts";
import { companionWords } from "../words.ts";
import { writeCount, writeDays, writeMinutes } from "../write-amount.ts";
import { LevelButton } from "../trail/level-button.tsx";
import "./growth-now.css";

/** The key of the name of each age. */
export const AGE_WORDS = {
  baby: "age.baby",
  littleOne: "age.littleOne",
  explorer: "age.explorer",
  bookLover: "age.bookLover",
  storyteller: "age.storyteller",
  sage: "age.sage",
} as const satisfies Readonly<Record<Age, string>>;

/** Says in words how far the hedgehog has grown, with a bar that shows the same. */
export function GrowthNow({ growth }: { readonly growth: Growth }): ReactNode {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  const { level, stars, share, steps, next } = growth;
  return (
    <div className="companion-growth">
      <LevelButton level={level} />
      <p className="companion-age">{say(AGE_WORDS[ageOf(level)])}</p>
      {stars > 0 && <p>{fillText(say("growth.stars"), { count: writeCount(stars, language) })}</p>}
      {/* Only for the eye: the sentence below says it better. */}
      {steps.all > 1 ? (
        <Steps {...steps} />
      ) : (
        <svg className="companion-way" viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden>
          <rect className="companion-way-done" width={share * 100} height="1" />
        </svg>
      )}
      <p>
        <WhatIsMissing next={next} />
      </p>
    </div>
  );
}

/** The way to the next level as a row of footprints: one for each day with a step. */
function Steps({ all, made }: Growth["steps"]): ReactNode {
  return (
    <span className="companion-steps" aria-hidden="true">
      {Array.from({ length: all }, (_, index) => (
        <svg key={index} viewBox="0 0 14 14" data-made={index < made || undefined}>
          <path d={FOOTPRINT} />
        </svg>
      ))}
    </span>
  );
}

/** Says how much reading is missing to the next level or star. */
export function WhatIsMissing({ next: { level, missing } }: Pick<Growth, "next">): ReactNode {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  const values = {
    level: String(level),
    ...("minutes" in missing
      ? { time: writeMinutes(missing.minutes, language) }
      : {
          days: writeDays(missing.days, language),
          time: writeMinutes(STEP_MINUTES, language),
        }),
  };
  if ("minutes" in missing) {
    return fillText(
      say(level === undefined ? "growth.minutesToStar" : "growth.minutesToLevel"),
      values,
    );
  }
  return fillText(say(level === undefined ? "growth.daysToStar" : "growth.daysToLevel"), values);
}
