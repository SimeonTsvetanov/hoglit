// What a reward is called. The key of its text is its code.
import type { RewardCode } from "@app/core/rewards";
import { useAppWords, useLaterWords, useWords } from "../words/index.ts";
import { emblemsWords } from "./emblem-words.ts";

/** Loads the names, and says whether they are there. `"missing"` when they do not load, as without a connection. */
export const useRewardNamesState = (): ReturnType<typeof useLaterWords> =>
  useLaterWords(emblemsWords);

/** Returns how to say what a reward is called. Only for what is drawn after `useRewardNamesState` has said `"there"`. */
export const useRewardName = (): ((code: RewardCode) => string) => useWords(emblemsWords);

/**
 * The same for a screen that does not wait for the names: until they are there, and without a connection, it says nothing. So it
 * does for a code that only a newer version of the app knows.
 */
export function useRewardNameWhenThere(): (code: string) => string | undefined {
  useLaterWords(emblemsWords); // it draws the component again when they have come
  const texts: Readonly<Record<string, string>> | undefined = useAppWords().textsOf(emblemsWords);
  return (code) => texts?.[code];
}
