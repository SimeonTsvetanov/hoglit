// Keeps the whole app on the device, so that it opens without a connection: also a part never opened before, and also in
// the other language.
//
// Its promise: a page never gets files of two versions. A version is kept whole or not at all, each has a store of its
// own, and a new one waits until every window of the old one is closed, which is what a browser does unless told otherwise.
// app/build/offline.ts fills in the constants below and app/test/service-worker.test.ts runs the result.

// The compiler knows this name as the global of any worker; ours is a service worker, which has more.
declare const self: ServiceWorkerGlobalScope;

/** Every file of this build. The integrity is the hash that the browser compares the content with. */
declare const KEPT_FILES: readonly { readonly address: string; readonly integrity: string }[];
/** What the names of our stores begin with. The origin can hold others. */
declare const STORE_PREFIX: string;
/** Another one for every build that differs in a single byte. */
declare const BUILD_ID: string;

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
 * Runs when no window of an older build is open any more, so nobody needs its files.
 *
 * With a newer build behind this one it leaves all stores alone: one of them is the newer one's, perhaps half filled, and
 * without it that build would never open offline. The newest one cleans up when its own turn comes.
 */
async function forgetOldBuilds(): Promise<void> {
  const names = await caches.keys();
  // Only now: a build that begins after this moment is not among the names.
  const { installing, waiting } = self.registration;
  if (installing !== null || waiting !== null) return;
  const old = names.filter((name) => name.startsWith(STORE_PREFIX) && name !== STORE);
  await Promise.all(old.map((name) => caches.delete(name)));
}

/**
 * Finds the page for an address that is not kept. Without its last slash, `/privacy`, a page is found all the same: with a
 * connection the server would lead there. Any other address opens the app.
 */
async function findPage(store: Cache, { url }: Request): Promise<Response | undefined> {
  // A whole address, because a path that begins with two slashes would be read as the name of another server.
  const page = new URL(url);
  page.pathname += "/";
  return (await store.match(page.href, { ignoreSearch: true })) ?? (await store.match("/"));
}

/**
 * Answers with the kept file, whatever the address says after a question mark. What is not kept comes from the network, so
 * a wrong address gives the server's own answer. Without a connection a page is looked for.
 */
async function answer(request: Request): Promise<Response> {
  const store = await caches.open(STORE);
  // ignoreVary: the browser asks for a script with other headers than the ones it was kept with.
  const kept = await store.match(request, { ignoreSearch: true, ignoreVary: true });
  if (kept !== undefined) return kept;
  try {
    return await fetch(request);
  } catch (cause: unknown) {
    const page = request.mode === "navigate" ? await findPage(store, request) : undefined;
    if (page === undefined) throw cause;
    return page;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(keepAll());
});

self.addEventListener("activate", (event) => {
  // `claim` takes over the page of the first visit, which began without a worker: it can then open its other parts without
  // a connection too, before any reload.
  event.waitUntil(forgetOldBuilds().then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const isOurs = new URL(request.url).origin === self.location.origin;
  if (request.method === "GET" && isOurs) event.respondWith(answer(request));
});
