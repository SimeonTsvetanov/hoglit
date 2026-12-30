// The body for a browser.
import { createPageFiles } from "./page-files.ts";
import type { Delivery, FilesPort } from "./port.ts";
import type { SharedPlace } from "./shared-place.ts";
import { ANDROID_BROWSER_ACCEPT } from "./web-pick.ts";
import { takeOpened } from "./web-opened.ts";

/**
 * Lets the reader pick files, drop them on the window and send them from other apps, for as long as the page lives. Made once,
 * by the composition root, and first of all: from then on no drop opens in the place of the app. The page has to have its
 * `body` by then.
 *
 * @param shared - Where the service worker puts a shared file. Left out where there is no such worker.
 */
export function createWebFiles(shared?: SharedPlace): FilesPort {
  const { port, deliver } = createPageFiles(
    navigator.userAgent.includes("Android") ? ANDROID_BROWSER_ACCEPT : "",
  );
  takeOpened(deliver);
  if (shared) {
    takeWaiting(shared, deliver).catch((cause: unknown) => {
      console.warn("The browser did not say whether a shared file waits:", cause);
    });
  }
  return port;
}

/** Loads what takes a shared file only when one waits, or when the worker has failed with one: most starts have none. */
async function takeWaiting(
  place: SharedPlace,
  deliver: (delivery: Delivery) => void,
): Promise<void> {
  if (!("caches" in window)) return; // a page without https
  if (location.search !== place.failed && !(await caches.has(place.store))) return;
  await (await import("./web-shared.ts")).takeShared(place, deliver);
}
