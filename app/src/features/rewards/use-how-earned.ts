// What a reward asks for and how far the reader is, in words.
import type { RewardCode } from "@app/core/rewards";
import { HOW_EARNED, useSayHowEarned } from "../../shell/emblems/index.ts";
import {
  fillText,
  useLanguage,
  useWords,
  writeCount,
  writeSeconds,
} from "../../shell/words/index.ts";
import type { ShelvedReward } from "./cabinet.ts";
import { cabinetWords } from "./words.ts";

/** Returns the functions that write both. */
export function useHowEarned(): {
  /** "7 days with a book, one after the other or not." */
  readonly sayHow: (code: RewardCode) => string;
  /** "4 of 7". Nothing for what happens once. */
  readonly sayDone: (progress: ShelvedReward) => string | undefined;
} {
  const say = useWords(cabinetWords);
  const [language] = useLanguage();
  return {
    sayHow: useSayHowEarned(),
    sayDone: ({ reward, done }) => {
      if (reward.goal === 1) return undefined;
      const write = HOW_EARNED[reward.counts].form === "time" ? writeSeconds : writeCount;
      return fillText(say("done"), {
        done: write(done, language),
        goal: write(reward.goal, language),
      });
    },
  };
}
