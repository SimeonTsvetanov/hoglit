// Waits for the texts of the room.
import { useLaterWords } from "../../shell/words/index.ts";
import { roomWords } from "./words.ts";

/**
 * Returns whether they are there.
 *
 * @throws When they do not load. The shell then says that this part cannot be shown, as it does for a screen without its code.
 */
export function useRoomWords(): boolean {
  const state = useLaterWords(roomWords);
  if (state === "missing") throw new Error("The texts of the room did not load.");
  return state === "there";
}
