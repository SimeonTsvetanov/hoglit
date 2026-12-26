// What a reward is given for, in a sentence: "7 days with a book, one after the other or not."
import { type RewardCode, REWARDS } from "@app/core/rewards";
import { fillText, useLanguage, useSayCount, useWords, writeSeconds } from "../words/index.ts";
import { HOW_EARNED, type HowEarned } from "./how-earned.ts";
import { emblemsWords } from "./emblem-words.ts";

const REWARD_BY_CODE = new Map(REWARDS.map((reward) => [reward.code, reward]));

/** Returns how to say it. Only for what is drawn after `useRewardNamesState` has said `"there"`. */
export function useSayHowEarned(): (code: RewardCode) => string {
  const say = useWords(emblemsWords);
  const sayCount = useSayCount(emblemsWords);
  const [language] = useLanguage();
  return (code) => {
    const reward = REWARD_BY_CODE.get(code);
    if (reward === undefined) return "";
    const how: HowEarned = HOW_EARNED[reward.counts];
    if (how.form === "count") return sayCount(how.key, reward.goal);
    return how.form === "time"
      ? fillText(say(how.key), { time: writeSeconds(reward.goal, language) })
      : say(how.key);
  };
}
