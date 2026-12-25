// Waits for the texts of the cabinet.
import { useLaterWords } from "../../shell/words/index.ts";
import { cabinetWords } from "./words.ts";

/**
 * Returns whether they are there.
 *
 * @throws When they do not load. The shell then says that this part cannot be shown, as it does for a screen without its code.
 */
export function useCabinetWords(): boolean {
  const state = useLaterWords(cabinetWords);
  if (state === "missing") throw new Error("The texts of the cabinet did not load.");
  return state === "there";
}
