// The body for a browser, and until W1-53 for Android too, whose app is a web view.
import type { FilesPort } from "./port.ts";
import { createReceivers } from "./receivers.ts";
import type { SharedPlace } from "./shared-place.ts";
import { takeDrops } from "./web-drop.ts";
import { createWebPick } from "./web-pick.ts";
import { takeOpened, takeShared } from "./web-shared.ts";

/**
 * Lets the reader pick files, drop them on the window and send them from other apps, for as long as the page lives. Made once,
 * by the composition root, and first of all: from then on no drop opens in the place of the app. The page has to have its
 * `body` by then.
 *
 * @param shared - Where the service worker puts a shared file. Left out where there is no such worker.
 */
export function createWebFiles(shared?: SharedPlace): FilesPort {
  const receivers = createReceivers();
  takeDrops(receivers);
  takeOpened(receivers.deliver);
  if (shared) {
    takeShared(shared, receivers.deliver).catch((cause: unknown) => {
      console.warn("The browser did not say whether a shared file waits:", cause);
    });
  }
  return {
    pick: createWebPick(),
    receiveWith: receivers.add,
    handOver: (files) => {
      receivers.deliver({ way: "pick", files, refused: [] });
    },
  };
}
