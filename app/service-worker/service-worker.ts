// Keeps the whole app on the device, so that it opens without a connection: also a part never opened before, and also in
// the other language.
//
// Its promise: a page never gets files of two versions. A version is kept whole or not at all, and each has a store of its
// own. A new one waits until every window of the old one is closed, which is what a browser does unless told otherwise, or
// until the reader asks for it. Then it has every open window loaded again.
// app/build/offline.ts fills in the constants below and app/test/service-worker.test.ts runs the result. The other side of
// the messages is app/src/shell/layers/app-versions.ts.

// The compiler knows this name as the global of any worker; ours is a service worker, which has more.
declare const self: ServiceWorkerGlobalScope;

/** Every file of this build. The integrity is the hash that the browser compares the content with. */
declare const KEPT_FILES: readonly { readonly address: string; readonly integrity: string }[];
/** What the names of our stores begin with. The origin can hold others. */
declare const STORE_PREFIX: string;
/** Another one for every build that differs in a single byte. */
declare const BUILD_ID: string;
/** What the app and this worker tell each other: app/src/version-messages.ts says what each word means. */
declare const VERSION_MESSAGES: Readonly<Record<"useNewVersion" | "loadAgain", string>>;

const STORE = `${STORE_PREFIX}${BUILD_ID}`;

/**
 * Fetches and keeps all files, or fails as a whole; the browser then tries again at a later visit.
 *
 * Past the browser's own cache (`reload`), which may still hold an older page. With the hash, because the server can get a
 * new version while we are fetching: the page under "/" would then be of another build than the files we keep with it.
 */
async function keepAll(): Promise<void> {
  const store = await caches.open(STORE);
  await store.addAll(
    KEPT_FILES.map(
      ({ address, integrity }) => new Request(address, { cache: "reload", integrity }),
    ),
  );
}

/**
 * Lists the stores of the builds before this one. A browser names stores in the order in which they were made, so one that
 * is newer, perhaps still half filled, is never among them.
 */
async function listOlderStores(): Promise<readonly string[]> {
  const names = await caches.keys();
  return names.filter(
    (name, place) => name.startsWith(STORE_PREFIX) && place < names.indexOf(STORE),
  );
}

/** Returns a kept file, whatever the address says after a question mark. */
function findKept(request: Request | string, store: string): Promise<Response | undefined> {
  // ignoreVary: the browser asks for a script with other headers than the ones it was kept with.
  return caches.match(request, { cacheName: store, ignoreSearch: true, ignoreVary: true });
}

/**
 * Takes over all windows and forgets the older builds. The page of the first visit, which began without a worker, can then
 * open its other parts without a connection too, before any reload.
 *
 * When there was an older build, every open window is loaded again: nobody will have the files of the old one any more. A
 * window is open now when the reader has asked for this build, has opened one in the very moment in which the last one was
 * closed, or has reloaded one past the worker (Shift and reload): the browser does not wait for that one, so it is loaded
 * again without a tap.
 */
async function takeOver(): Promise<void> {
  const older = await listOlderStores();
  // An empty store is what an interrupted first visit leaves behind. No window has ever run from it.
  const pages = await Promise.all(older.map((store) => findKept("/", store)));
  await self.clients.claim();
  if (pages.some((page) => page !== undefined)) {
    // includeUncontrolled: a page that is still loading may not be ours yet.
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const window of windows) window.postMessage(VERSION_MESSAGES.loadAgain);
  }
  // Last, because a store that cannot be deleted ends this function: the windows know by then what to do.
  await Promise.all(older.map((name) => caches.delete(name)));
}

/**
 * Finds the page for an address that is not kept. Without its last slash, `/privacy`, a page is found all the same: with a
 * connection the server would lead there. Any other address opens the app.
 */
async function findPage({ url }: Request): Promise<Response | undefined> {
  // A whole address, because a path that begins with two slashes would be read as the name of another server.
  const page = new URL(url);
  page.pathname += "/";
  return (await findKept(page.href, STORE)) ?? (await findKept("/", STORE));
}

/**
 * Answers with the kept file. What is not kept comes from the network, so a wrong address gives the server's own answer.
 * Without a connection a page is looked for.
 */
async function answer(request: Request): Promise<Response> {
  const kept = await findKept(request, STORE);
  if (kept !== undefined) return kept;
  try {
    return await fetch(request);
  } catch (cause: unknown) {
    const page = request.mode === "navigate" ? await findPage(request) : undefined;
    if (page === undefined) throw cause;
    return page;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(keepAll());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(takeOver());
});

self.addEventListener("message", (event) => {
  if (event.data === VERSION_MESSAGES.useNewVersion) event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const isOurs = new URL(request.url).origin === self.location.origin;
  if (request.method === "GET" && isOurs) event.respondWith(answer(request));
});
