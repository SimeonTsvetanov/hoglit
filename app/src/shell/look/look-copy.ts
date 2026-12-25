// The choice of the reader where the first paint can read it: one word in `localStorage`. The storage of the app answers only
// after the browser has painted, and a reader with a fixed look would see the other one flash by. The copy is written in the
// moment of the choice and the record (look-store.ts) a little later, so where the two differ the copy is the newer one. Nothing
// else of ours is in `localStorage`.
import { INTERNAL_ID } from "@app/core/contracts";
import { type LookChoice, toLookChoice } from "./look-choice.ts";

const KEY = `${INTERNAL_ID}:look`;
/** With this event the app tells the first script of the page, which alone knows the time zones, what to show from now on. */
const CHOSEN = "look-chosen";

/** Returns the copy, or `undefined` where there is none and where the browser refuses to say. */
export function readCopy(): LookChoice | undefined {
  try {
    const word = localStorage.getItem(KEY);
    return word === null ? undefined : toLookChoice(word);
  } catch {
    return undefined; // because a browser that stores nothing throws here, and the app has to open all the same
  }
}

/** Shows what was chosen, now and at the next first paint. */
export function tellChoice(choice: LookChoice): void {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // The look holds until the app is closed, and the next start brings it back a moment after the first paint.
  }
  document.dispatchEvent(new CustomEvent(CHOSEN, { detail: choice }));
}

/** Calls back whenever the app shows another choice. */
export function hearChoice(onChoice: (choice: LookChoice) => void): void {
  document.addEventListener(CHOSEN, (event) => {
    onChoice(toLookChoice(String((event as CustomEvent<unknown>).detail)));
  });
}
