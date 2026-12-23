// Keeps the look right while the app is open.
import { followDaylight } from "../daylight/index.ts";
import { DEFAULT_CHOICE, lookFor } from "./look-choice.ts";
import { showLook } from "./show-look.ts";

/** Shows the look of now, and changes it when evening or morning comes. `first-look.ts` has shown the first one. */
export function followDay(): void {
  // TODO(W1-41): the choice of the reader, in the place of DEFAULT_CHOICE. Here it can come from the storage.
  followDaylight((daylight) => {
    showLook(lookFor(DEFAULT_CHOICE, daylight));
  });
}
