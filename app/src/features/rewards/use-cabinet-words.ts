// Waits for the texts of the cabinet and for the names of the rewards.
import { useRewardNamesState } from "../../shell/emblems/index.ts";
import { useLaterWords } from "../../shell/words/index.ts";
import { cabinetWords } from "./words.ts";

/**
 * Returns whether they are there.
 *
 * @throws When they do not load. The shell then says that this part cannot be shown, as it does for a screen without its code.
 */
export function useCabinetWords(): boolean {
  const states = [useLaterWords(cabinetWords), useRewardNamesState()];
  if (states.includes("missing")) throw new Error("The texts of the cabinet did not load.");
  return states.every((state) => state === "there");
}
