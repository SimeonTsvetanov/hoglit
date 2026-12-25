// Keeps the app on the device, so that it opens without a connection: also a screen never opened before, and also in the
// other language. What is large, or needed by few, is a later part: it is kept when it is first used.
//
// Its promise: a page never gets files of two versions. A version is kept whole or not at all, and each has a store of its
// own. A new one waits until every window of the old one is closed, which is what a browser does unless told otherwise, or
// until the reader asks for it. Then it has every open window loaded again. A later part has a store of its own too, named
// after what is in it: two versions with the same part share it, and one with another part never looks into it.
// app/build/offline.ts fills in the constants below; app/test/service-worker.test.ts and later-parts.test.ts run the
// result. The other side of the messages is app/src/shell/layers/app-versions.ts.

// The compiler knows this name as the global of any worker; ours is a service worker, which has more.
declare const self: ServiceWorkerGlobalScope;

/** A file of this build. The integrity is the hash that the browser compares the content with. */
interface HashedFile {
  readonly address: string;
  readonly integrity: string;
}

/** Files that are kept together when one of them is first used. The id is another one when a single byte differs. */
interface LaterPart {
  readonly name: string;
  readonly id: string;
  /** Whether it is kept as soon as the app stands, also when nobody has used it yet. */
  readonly isForEverybody: boolean;
  readonly files: readonly HashedFile[];
}

/** Every file that is kept at the first visit. */
declare const KEPT_FILES: readonly HashedFile[];
/** What is kept later. No file is in two parts, or also among those of the first visit. */
declare const BUILT_PARTS: readonly LaterPart[];
/** The address of the note that stands in for a page of a later part: it says that the other one is not here yet. */
declare const NOT_KEPT_NOTE: string;
/** What the names of our stores begin with. The origin can hold others. */
declare const STORE_PREFIX: string;
/** Another one for every build that differs in a single byte. */
declare const BUILD_ID: string;
/** What the app and this worker tell each other: app/src/version-messages.ts says what each word means. */
declare const VERSION_MESSAGES: Readonly<
  Record<"useNewVersion" | "loadAgain" | "keepUsed" | "keepForEverybody", string>
>;
/** Where a shared file comes in and waits for the app: app/src/shared-files.ts. */
declare const SHARED_FILES: Readonly<Record<"address" | "field" | "store" | "failed", string>>;

/** Read once, because the build writes the whole list wherever its name stands. */
const LATER_PARTS = BUILT_PARTS;
const STORE = `${STORE_PREFIX}${BUILD_ID}`;
const PART_PREFIX = `${STORE_PREFIX}part:`;

/**
 * How long the download of a later part may take. Ours: one that stalls would hold back a new version that is whole, and
 * every later use of the part would wait for it too. The price is that a part which needs longer is never kept. A reading
 * font of 170 KB is here in time at 45 kbit/s, and there the first visit itself takes nearly a minute.
 */
const PART_TIME_LIMIT_MS = 30_000;

const storeOf = ({ name, id }: LaterPart): string => `${PART_PREFIX}${name}:${id}`;

/**
 * Fetches files into a store: all of them, or none and it fails.
 *
 * Past the browser's own cache (`reload`), which may still hold an older page. With the hash, because the server can get a
 * new version while we are fetching: the page under "/" would then be of another build than the files we keep with it.
 *
 * @param signal - Ends the download, which then fails. Without it, only the browser gives up.
 */
async function fetchInto(
  name: string,
  files: readonly HashedFile[],
  signal: AbortSignal | null = null,
): Promise<void> {
  const store = await caches.open(name);
  await store.addAll(
    files.map(
      ({ address, integrity }) => new Request(address, { cache: "reload", integrity, signal }),
    ),
  );
}

/** Returns a kept file, whatever the address says after a question mark. */
function findKept(address: string, store: string): Promise<Response | undefined> {
  // ignoreVary: the browser asks for a script with other headers than the ones it was kept with.
  return caches.match(address, { cacheName: store, ignoreSearch: true, ignoreVary: true });
}

/** Finds the later part that a file belongs to. */
function findPart(address: string): LaterPart | undefined {
  const { pathname } = new URL(address);
  return LATER_PARTS.find(({ files }) => files.some((file) => file.address === pathname));
}

/** Asks for each file, because a browser that is ended in the middle may leave a store with some of them. */
async function isWhole(part: LaterPart): Promise<boolean> {
  const kept = await Promise.all(part.files.map(({ address }) => findKept(address, storeOf(part))));
  return !kept.includes(undefined);
}

/** The parts that are being fetched, by name. A page often asks for two files of one part at the same moment. */
const downloads = new Map<string, Promise<void>>();

function download(part: LaterPart): Promise<void> {
  const running =
    downloads.get(part.name) ??
    fetchInto(storeOf(part), part.files, AbortSignal.timeout(PART_TIME_LIMIT_MS)).finally(() =>
      downloads.delete(part.name),
    );
  downloads.set(part.name, running);
  return running;
}

/** Keeps a later part unless it is here already. Returns whether it is here, whole. */
async function keepPart(part: LaterPart): Promise<boolean> {
  try {
    if (!(await isWhole(part))) await download(part);
    return true;
  } catch {
    // because there is no connection, or one that stalls, the server has another version, or the device has no room: the
    // reader gets the file from the network, if there is one, and the next use tries again
    return false;
  }
}

/**
 * Keeps this version: all files of the first visit, or it fails as a whole and the browser tries again at a later visit.
 *
 * Then also the parts that the reader has used in the version before and that are others now, so that they open without a
 * connection after the update too. One that does not come, or not in time, stops nothing: it is fetched at its next use.
 */
async function keepVersion(): Promise<void> {
  await fetchInto(STORE, KEPT_FILES);
  const names = await caches.keys();
  const used = LATER_PARTS.filter((part) =>
    names.some((name) => name.startsWith(`${PART_PREFIX}${part.name}:`)),
  );
  await Promise.all(used.map(keepPart));
}

/**
 * Lists our stores that nobody needs once this build has taken over: older builds, and parts that this one does not name.
 *
 * A browser names stores in the order in which they were made, so a build behind ours is a newer one, which is perhaps still
 * being kept. It may count on any part that it has found here, also an old one, so then all parts stay: the newer build
 * deletes what is left of them when it takes over.
 */
async function listLeftStores(): Promise<readonly string[]> {
  const names = await caches.keys();
  const isPart = (name: string): boolean => name.startsWith(PART_PREFIX);
  const builds = names.filter((name) => name.startsWith(STORE_PREFIX) && !isPart(name));
  const older = builds.slice(0, builds.indexOf(STORE));
  if (builds.at(-1) !== STORE) return older;
  const needed = new Set(LATER_PARTS.map(storeOf));
  return [...older, ...names.filter((name) => isPart(name) && !needed.has(name))];
}

/**
 * Takes over all windows and forgets what is left of older builds. The page of the first visit, which began without a
 * worker, can then open its other screens without a connection too, before any reload.
 *
 * When there was an older build, every open window is loaded again: nobody will have the files of the old one any more. A
 * window is open now when the reader has asked for this build, has opened one in the very moment in which the last one was
 * closed, or has reloaded one past the worker (Shift and reload): the browser does not wait for that one, so it is loaded
 * again without a tap.
 */
async function takeOver(): Promise<void> {
  const left = await listLeftStores();
  // An empty store is what an interrupted first visit leaves behind. No window has ever run from it.
  const pages = await Promise.all(left.map((store) => findKept("/", store)));
  await self.clients.claim();
  if (pages.some((page) => page !== undefined)) {
    // includeUncontrolled: a page that is still loading may not be ours yet.
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const window of windows) window.postMessage(VERSION_MESSAGES.loadAgain);
  }
  // Last, because a store that cannot be deleted ends this function: the windows know by then what to do.
  await Promise.all(left.map((name) => caches.delete(name)));
}

/**
 * Finds a page for an address that nobody answers. Without its last slash, `/privacy`, a page is found all the same: with a
 * connection the server would lead there. For a page that is not here yet stands the one that says so. Any other address
 * opens the app.
 */
async function findPage(address: string): Promise<Response | undefined> {
  // A whole address, because a path that begins with two slashes would be read as the name of another server.
  const page = new URL(address);
  page.pathname = page.pathname.replace(/\/?$/, "/");
  const part = findPart(page.href);
  if (part === undefined) return (await findKept(page.href, STORE)) ?? findKept("/", STORE);
  return (await isWhole(part))
    ? findKept(page.href, storeOf(part))
    : findKept(NOT_KEPT_NOTE, STORE);
}

/** Finds a file of this build on the device. A later part that is not here yet is kept first. */
async function findFile(address: string): Promise<Response | undefined> {
  const part = findPart(address);
  if (part === undefined) return findKept(address, STORE);
  return (await keepPart(part)) ? findKept(address, storeOf(part)) : undefined;
}

/**
 * Answers with the kept file. What is not kept comes from the network, so a wrong address gives the server's own answer.
 * Without a connection a page is looked for.
 */
async function answer(request: Request): Promise<Response> {
  const kept = await findFile(request.url);
  if (kept !== undefined) return kept;
  try {
    return await fetch(request);
  } catch (cause: unknown) {
    const page = request.mode === "navigate" ? await findPage(request.url) : undefined;
    if (page === undefined) throw cause;
    return page;
  }
}

/** What one share may hold: one audiobook of the largest that the app takes, in as many files as it has chapters. */
const MOST_SHARED = { files: 1000, bytes: 2 * 1024 ** 3 };

/**
 * Takes what another app has shared, and opens the app, which adds it to the shelf (`web-shared.ts` in platform.files). The
 * browser sends it here as a form; nothing of it goes to the server.
 */
async function takeShared(request: Request): Promise<Response> {
  const { address, field, store, failed } = SHARED_FILES;
  const batch = `${address}/${String(Date.now())}`;
  try {
    const form = await request.formData();
    const files = form.getAll(field).filter((item) => item instanceof File);
    // Any page on the web can send a form here, and as much as it likes.
    const bytes = files.reduce((sum, { size }) => sum + size, 0);
    if (files.length > MOST_SHARED.files || bytes > MOST_SHARED.bytes) {
      throw new Error(`${String(files.length)} files with ${String(bytes)} bytes are too many.`);
    }
    const waiting = await caches.open(store);
    // One after the other: together, large books would need twice their room at once.
    for (const [place, file] of files.entries()) {
      const name = encodeURIComponent(file.name);
      await waiting.put(`${batch}-${String(place)}/${name}`, new Response(file));
    }
    return Response.redirect(files.length > 0 ? "/" : `/${failed}`, 303);
  } catch (cause: unknown) {
    console.warn("A shared file was not kept, and the reader is told to add it by hand:", cause);
    return Response.redirect(`/${failed}`, 303);
  }
}

/** Keeps the later parts that a page has used before this worker could answer it. */
async function keepUsed(addresses: readonly string[]): Promise<void> {
  const used = new Set(addresses.map(findPart).filter((part) => part !== undefined));
  await Promise.all([...used].map(keepPart));
}

/** Keeps what everybody needs behind the first screen. A page asks at every start, so one that did not come is tried again. */
async function keepForEverybody(): Promise<void> {
  await Promise.all(LATER_PARTS.filter((part) => part.isForEverybody).map(keepPart));
}

self.addEventListener("install", (event) => {
  event.waitUntil(keepVersion());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(takeOver());
});

self.addEventListener("message", (event) => {
  // One word alone, or a list that begins with the word.
  const said = event.data as unknown;
  const [word, ...rest] = (Array.isArray(said) ? said : [said]) as readonly unknown[];
  if (word === VERSION_MESSAGES.useNewVersion) event.waitUntil(self.skipWaiting());
  if (word === VERSION_MESSAGES.keepForEverybody) event.waitUntil(keepForEverybody());
  if (word === VERSION_MESSAGES.keepUsed) event.waitUntil(keepUsed(rest.map(String)));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (origin !== self.location.origin) return;
  if (request.method === "GET") event.respondWith(answer(request));
  if (request.method === "POST" && pathname === SHARED_FILES.address) {
    event.respondWith(takeShared(request));
  }
});
