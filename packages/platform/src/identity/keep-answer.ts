// The first thing that happens when Google sends the page back. The proof stands in the address then, where a history or a
// screenshot could keep it, so it is taken out before anything else is loaded.
import { ANSWER_KEY } from "./answer-key.ts";

/** What {@link keepAnswer} needs of a window. */
export interface ReturnedWindow {
  readonly location: Pick<Location, "hash" | "replace">;
  readonly sessionStorage: Pick<Storage, "setItem">;
}

/**
 * Puts the answer of Google away for `takeAnswer`, and opens the app in place of this address, which then stands in no history.
 *
 * @param appAddress - Where the app looks for the answer.
 */
export function keepAnswer({ location, sessionStorage }: ReturnedWindow, appAddress: string): void {
  const answer = location.hash.slice(1);
  if (answer !== "") sessionStorage.setItem(ANSWER_KEY, answer);
  location.replace(appAddress);
}
