// The level and the health of the hedgehog, as they stand beside its picture on the shelf and in the menu, and on its screen.
import type { ReactNode } from "react";
import { Icon } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { fillText } from "../fill-text.ts";
import type { Feeling, HealthNow } from "../health-now.ts";
import { companionWords } from "../words.ts";
import { writeMinutes } from "../write-amount.ts";
import "./vital-signs.css";

const FEELING_WORDS = {
  asleep: "health.asleep",
  hungry: "health.hungry",
  fine: "health.fine",
  lively: "health.lively",
} as const satisfies Readonly<Record<Feeling, string>>;

/** Shows the health as a heart with a bar. */
export function HealthBar({ health }: Pick<HealthNow, "health">): ReactNode {
  return (
    <span className="companion-health">
      <Icon name="heart" />
      <span className="companion-health-number">{health}</span>
      <svg
        className="companion-health-bar"
        viewBox="0 0 100 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect className="companion-health-left" width={health} height="1" />
      </svg>
    </span>
  );
}

/** Says how it feels, and what would do it good. */
export function useHealthWords({ feeling, minutesMissing }: HealthNow): string {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  const feels = say(FEELING_WORDS[feeling]);
  if (minutesMissing === 0) return feels;
  const time = writeMinutes(minutesMissing, language);
  return `${feels} ${fillText(say("health.missing"), { time })}`;
}

/** The health on the screen of the hedgehog: the bar, and below it how it feels. */
export function HealthLine({ now }: { readonly now: HealthNow }): ReactNode {
  const say = useWords(companionWords);
  return (
    <div className="companion-health-line">
      <div role="img" aria-label={fillText(say("health.label"), { health: String(now.health) })}>
        <HealthBar health={now.health} />
      </div>
      <p>{useHealthWords(now)}</p>
    </div>
  );
}
