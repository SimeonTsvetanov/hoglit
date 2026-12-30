// Waits for the texts that come only with the room or with the finds.
import { useLaterWords } from "../../shell/words/index.ts";
import { clothesWords, findWords, roomWords, shipWords } from "./later-words.ts";

/**
 * Returns whether the texts of the room are there.
 *
 * @throws When they do not load. The shell then says that this part cannot be shown, as it does for a screen without its code.
 */
export const useRoomWords = (): boolean => areThere(useLaterWords(roomWords));

/**
 * Returns whether the texts of the ship are there.
 *
 * @throws When they do not load, as `useRoomWords`.
 */
export const useShipWords = (): boolean => areThere(useLaterWords(shipWords));

/**
 * Returns whether the texts of the finds are there.
 *
 * @throws When they do not load, as `useRoomWords`.
 */
export const useFindWords = (): boolean => areThere(useLaterWords(findWords));

/**
 * Returns whether the texts of the wardrobe are there.
 *
 * @throws When they do not load, as `useRoomWords`.
 */
export const useClothesWords = (): boolean => areThere(useLaterWords(clothesWords));

function areThere(state: ReturnType<typeof useLaterWords>): boolean {
  if (state === "missing") throw new Error("Texts of feature.companion did not load.");
  return state === "there";
}
