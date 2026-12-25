// What a reward asks for and how far the reader is, in words.
import type { Reward } from "@app/core/rewards";
import {
  fillText,
  useLanguage,
  useSayCount,
  useWords,
  writeCount,
  writeSeconds,
} from "../../shell/words/index.ts";
import type { ShelvedReward } from "./cabinet.ts";
import { HOW_EARNED, type HowEarned } from "./how-earned.ts";
import { cabinetWords } from "./words.ts";

/** Returns the functions that write both. */
export function useHowEarned(): {
  /** "7 days with a book, one after the other or not." */
  readonly sayHow: (reward: Reward) => string;
  /** "4 of 7". Nothing for what happens once. */
  readonly sayDone: (progress: ShelvedReward) => string | undefined;
} {
  const say = useWords(cabinetWords);
  const sayCount = useSayCount(cabinetWords);
  const [language] = useLanguage();
  const howOf = ({ counts }: Reward): HowEarned => HOW_EARNED[counts];
  return {
    sayHow: (reward) => {
      const how = howOf(reward);
      if (how.form === "count") return sayCount(how.key, reward.goal);
      return how.form === "time"
        ? fillText(say(how.key), { time: writeSeconds(reward.goal, language) })
        : say(how.key);
    },
    sayDone: ({ reward, done }) => {
      if (reward.goal === 1) return undefined;
      const write = howOf(reward).form === "time" ? writeSeconds : writeCount;
      return fillText(say("done"), {
        done: write(done, language),
        goal: write(reward.goal, language),
      });
    },
  };
}
