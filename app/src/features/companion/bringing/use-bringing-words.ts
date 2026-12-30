// Waits for the texts of this folder. Apart from ../use-later-texts.ts, which comes only with the room: this part is kept for everybody.
import { useLaterWords } from "../../../shell/words/index.ts";
import { bringingWords } from "../later-words.ts";

/**
 * Returns whether the texts are there with which the hedgehog brings a book.
 *
 * @throws When they do not load. The shell then says that this part cannot be shown.
 */
export function useBringingWords(): boolean {
  const state = useLaterWords(bringingWords);
  if (state === "missing") throw new Error("The texts for a book on its way did not load.");
  return state === "there";
}
