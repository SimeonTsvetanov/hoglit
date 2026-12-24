// The choice of the reader where the first paint can read it: one word in `localStorage`. The storage of the app answers only
// after the browser has painted, and a reader with a fixed look would see the other one flash by. The record (look-store.ts) is
// the truth, and every start brings this copy in line with it. Nothing else of ours is in `localStorage`.
import { INTERNAL_ID } from "@app/core/contracts";
import { DEFAULT_CHOICE, type LookChoice, toLookChoice } from "./look-choice.ts";

const KEY = `${INTERNAL_ID}:look`;
/** With this event the app tells the first script of the page, which alone knows the time zones, what to show from now on. */
const CHOSEN = "look-chosen";

/** Returns the copy, or the usual choice where there is none and where the browser refuses to say. */
export function readCopy(): LookChoice {
  try {
    return toLookChoice(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_CHOICE; // because a browser that stores nothing throws here, and the app has to open all the same
  }
}

/** Shows what was chosen, now and at the next first paint. */
export function tellChoice(choice: LookChoice): void {
  try {
    if (choice === DEFAULT_CHOICE) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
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
