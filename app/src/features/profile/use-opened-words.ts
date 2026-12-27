// Waits for the texts that only the opened profile needs.
import { useLaterWords } from "../../shell/words/index.ts";
import { openedWords } from "./words.ts";

/**
 * Returns whether they are there.
 *
 * @throws When they do not load. The shell then says that this part cannot be shown, as it does for a screen without its code.
 */
export function useOpenedWords(): boolean {
  const state = useLaterWords(openedWords);
  if (state === "missing") throw new Error("The texts of the profile did not load.");
  return state === "there";
}
