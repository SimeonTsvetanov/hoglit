// The seals of the years. This year has a place from its first day, so that there is always one to work on.
import type { SealMetal, YearSeal } from "@app/core/rewards";
import type { ReactNode } from "react";
import { fillText, useSayCount, useWords } from "../../../shell/words/index.ts";
import { cabinetWords } from "../words.ts";
import { Emblem } from "./emblem.tsx";
import "./year-seals.css";

const METAL_WORDS = {
  bronze: "seals.bronze",
  silver: "seals.silver",
  gold: "seals.gold",
} as const satisfies Readonly<Record<SealMetal, string>>;

/** Draws this year, and the earlier ones that have a seal. */
export function YearSeals({ seals }: { readonly seals: readonly YearSeal[] }): ReactNode {
  const say = useWords(cabinetWords);
  const sayCount = useSayCount(cabinetWords);
  return (
    <ul className="year-seals">
      {seals
        .filter(({ metal }, index) => index === 0 || metal !== undefined)
        .map(({ year, days, metal, next }, index) => (
          <li key={year} className="year-seal">
            <Emblem of={`seal-${metal ?? "bronze"}`} isEarned={metal !== undefined} />
            <span className="year-seal-words">
              <span className="year-seal-year">
                {metal === undefined
                  ? year
                  : fillText(say("seals.earned"), { year, metal: say(METAL_WORDS[metal]) })}
              </span>
              <span>{sayCount("seals.days", days)}</span>
              {index === 0 && next !== undefined && (
                <span>
                  {fillText(sayCount("seals.next", next.days - days), {
                    metal: say(METAL_WORDS[next.metal]),
                  })}
                </span>
              )}
            </span>
          </li>
        ))}
    </ul>
  );
}
