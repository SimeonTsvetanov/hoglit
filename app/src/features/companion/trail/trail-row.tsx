// One level of the trail: its piece of the line, its number, and what there is to say about it.
import { ageOf, LAST_LEVEL } from "@app/core/companion";
import type { ReactNode } from "react";
import {
  fillText,
  useLanguage,
  useWords,
  writeDay,
  writeDays,
  writeMinutes,
} from "../../../shell/words/index.ts";
import { drawingOf } from "../drawing.ts";
import { useGiftName } from "../gift-names.ts";
import { GiftIcon } from "../ui/gift.tsx";
import { AGE_WORDS } from "../ui/growth-now.tsx";
import { companionWords } from "../words.ts";
import { LEVELS_PER_TURN, pointsOfStep } from "./trail-line.ts";
import type { TrailStep } from "./trail-steps.ts";
import "./trail-row.css";

const YEAR_LENGTH = "YYYY".length;

interface TrailRowProps {
  readonly step: TrailStep;
  /** YYYY-MM-DD: a day of another year says its year too. */
  readonly today: string;
}

/** Draws a level. The one where the hedgehog is now, and those with which an age begins, are larger and show it. */
export function TrailRow({ step, today }: TrailRowProps): ReactNode {
  const say = useWords(companionWords);
  const sayGift = useGiftName();
  const { level, begins, gift, way } = step;
  const isHere = way.is === "here";
  const isFar = way.is === "ahead" && way.missing === undefined;
  const age = isHere ? ageOf(level) : begins;
  return (
    <li
      className={`companion-step companion-step--${isFar ? "far" : way.is}`}
      aria-current={isHere ? "step" : undefined}
      value={level}
    >
      <span className="companion-step-line">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={pointsOfStep(level, LAST_LEVEL)} />
        </svg>
        <span className="companion-step-number" data-bend={level % LEVELS_PER_TURN}>
          {level}
        </span>
      </span>
      <span className="companion-step-words">
        {begins !== undefined && <strong>{say(AGE_WORDS[begins])}</strong>}
        {gift && <span className="companion-step-gift">{sayGift(gift)}</span>}
        {isHere && <strong>{say("trail.here")}</strong>}
        <WhenOrHowFar way={way} today={today} />
      </span>
      <span className="companion-step-pictures">
        {gift && <GiftIcon of={gift} />}
        {age !== undefined && (
          <img className="companion-step-picture" src={drawingOf(age)} alt="" loading="lazy" />
        )}
      </span>
    </li>
  );
}

function WhenOrHowFar({ way, today }: Pick<TrailStep, "way"> & Pick<TrailRowProps, "today">) {
  const say = useWords(companionWords);
  const [language] = useLanguage();
  if (way.is === "here") return null;
  if (way.is === "behind") {
    if (way.day === undefined) return <span>{say("trail.behind")}</span>;
    const hasYear = way.day.slice(0, YEAR_LENGTH) !== today.slice(0, YEAR_LENGTH);
    return <span>{writeDay(way.day, language, hasYear)}</span>;
  }
  if (way.missing === undefined) return null;
  const text =
    "minutes" in way.missing
      ? fillText(say("trail.afterMinutes"), { time: writeMinutes(way.missing.minutes, language) })
      : fillText(say("trail.afterDays"), { days: writeDays(way.missing.days, language) });
  return <span>{text}</span>;
}
