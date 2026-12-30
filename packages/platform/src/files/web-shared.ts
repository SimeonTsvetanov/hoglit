// Files that another app shares with ours in a browser: the service worker has put them into a store before any page was open.
// Loaded only when one waits (web.ts).
import { giveFile } from "./given-file.ts";
import type { Delivery, GivenFile } from "./port.ts";
import type { SharedPlace } from "./shared-place.ts";
import { NOT_READ } from "./web-opened.ts";

/**
 * How often a shared file is offered. It waits until it is on the shelf, so that an app that is ended meanwhile loses nothing;
 * but one that ends the app itself would do so at every start.
 */
const MOST_TRIES = 3;

/** Hands over what waits, once, when the app starts. Whoever calls it knows that there are stores: a page without https has none. */
export async function takeShared(
  place: SharedPlace,
  deliver: (delivery: Delivery) => void,
): Promise<void> {
  if (location.search === place.failed) {
    // Told once and not again after a reload.
    history.replaceState(history.state, "", location.pathname + location.hash);
    deliver({ way: "shareIn", files: [], refused: [NOT_READ] });
  }
  // Asked first, because to open one is to make it.
  if (!(await caches.has(place.store))) return;
  const store = await caches.open(place.store);
  const triesAddress = `${place.address}/tries`;
  const tries = Number(await (await store.match(triesAddress))?.text()) || 0;
  const kept = (await store.keys()).filter(({ url }) => new URL(url).pathname !== triesAddress);
  if (kept.length === 0 || tries >= MOST_TRIES) {
    await caches.delete(place.store);
    if (kept.length > 0) deliver({ way: "shareIn", files: [], refused: [NOT_READ] });
    return;
  }
  await store.put(triesAddress, new Response(String(tries + 1)));
  const files = await Promise.all(kept.map((request) => openKept(store, request)));
  deliver({
    way: "shareIn",
    files: files.filter((file) => file !== undefined),
    refused: [],
    isUnproven: true,
    done: () => {
      void forget(store, [...kept.map(({ url }) => url), triesAddress], place.store);
    },
  });
}

/** Opens a kept file under the name that it had: the end of its address. */
async function openKept(store: Cache, request: Request): Promise<GivenFile | undefined> {
  const content = await (await store.match(request))?.blob();
  const name = decodeURIComponent(request.url.slice(request.url.lastIndexOf("/") + 1));
  return content && giveFile(new File([content], name));
}

/** Deletes what is on the shelf now. What has come meanwhile stays for the next start. */
async function forget(store: Cache, addresses: readonly string[], name: string): Promise<void> {
  await Promise.all(addresses.map((address) => store.delete(address)));
  if ((await store.keys()).length === 0) await caches.delete(name);
}
