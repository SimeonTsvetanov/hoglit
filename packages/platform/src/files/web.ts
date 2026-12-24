// The body for a browser, and until W1-53 for Android too, whose app is a web view.
import type { FilesPort } from "./port.ts";
import { createReceivers } from "./receivers.ts";
import { takeDrops } from "./web-drop.ts";
import { createWebPick } from "./web-pick.ts";

/**
 * Lets the reader pick files and drop them on the window for as long as the page lives. Made once, by the composition root,
 * and first of all: from then on no drop opens in the place of the app. The page has to have its `body` by then.
 */
export function createWebFiles(): FilesPort {
  const receivers = createReceivers();
  takeDrops(receivers);
  return { pick: createWebPick(), receiveWith: receivers.add };
}
