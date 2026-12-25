// The version of the app that runs, and a newer one beside it. The service worker (app/service-worker) keeps both and never
// mixes them; this is the side of the window: it asks for a new version, says when one is ready, and loads the page again.
import { createSubscribers } from "@app/core/contracts";

/** A newer version of the app, for whoever tells the reader about it. */
export interface NewVersion {
  /** Returns the one that is on the device, whole, and waits for the reader: for another version another object. */
  readonly waiting: () => object | undefined;
  /** Calls back when the answer may have changed. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** Puts it into every open window, this one too. Each loads its page again and shows the same screens. */
  readonly use: () => void;
}

/** Stands where no version can wait: in an app from a store, and while developing. */
export const NO_NEW_VERSION: NewVersion = {
  waiting: () => undefined,
  subscribe: () => () => undefined,
  use: () => undefined,
};

/** The versions of an app that a service worker keeps. */
interface AppVersions extends NewVersion {
  /** Keeps this version for use without a connection and asks for a newer one. Called once, when the first screen is there. */
  readonly keep: () => Promise<void>;
}

/** The words between a window and the service worker; app/src/version-messages.ts says what each means. */
export type VersionMessages = Readonly<
  Record<"useNewVersion" | "loadAgain" | "keepUsed" | "keepForEverybody", string>
>;

/** What this file uses of the browser. A test hands over a made-up one. */
export interface VersionBrowser {
  readonly workers: Pick<ServiceWorkerContainer, "addEventListener" | "register" | "controller">;
  readonly document: Pick<Document, "addEventListener" | "visibilityState">;
  /** Makes what tells which files the page has loaded: a new `PerformanceObserver`. */
  readonly createFileObserver: (
    onFiles: PerformanceObserverCallback,
  ) => Pick<PerformanceObserver, "observe">;
  readonly location: Pick<Location, "reload">;
  /** The time in milliseconds, on a clock that also goes on while the device sleeps: `Date.now`. */
  readonly now: () => number;
}

/** What the versions of an app start with. */
interface AppVersionsOptions extends VersionBrowser {
  readonly messages: VersionMessages;
}

const WORKER = "/service-worker.js";

/**
 * How long the app does not ask again after it has asked for a new version. Ours: whoever keeps it open for days hears of
 * one when they next come back to it, and going to and fro between two apps costs no request each time. An app that stays
 * in front does not ask: that would need a timer.
 */
const PAUSE_MS = 60 * 60 * 1000;

/** Creates the pause between two questions. It begins now. */
function createPause(now: () => number) {
  let begun = now();
  return {
    begin: (): void => {
      begun = now();
    },
    // Without the sign, because a clock can be set back; it would else keep us from asking for as long.
    isOver: (): boolean => Math.abs(now() - begun) >= PAUSE_MS,
  };
}

function reportSubscriber(cause: unknown): void {
  console.error(
    "A function given to the subscribe of the new version failed when a version came or went. " +
      "The cause follows; repair that function.",
    cause,
  );
}

/** Keeps the app on the device. Returns `undefined`, and tells the developer, when that cannot be. */
async function register(
  workers: VersionBrowser["workers"],
): Promise<ServiceWorkerRegistration | undefined> {
  try {
    return await workers.register(WORKER);
  } catch (cause: unknown) {
    // because the app works without it as long as there is a connection, so the reader is not disturbed
    const next = `Look for ${WORKER} in the network panel: is it there, and is it a script?`;
    console.error(`The app does not open without a connection yet. ${next}`, cause);
    return undefined;
  }
}

/**
 * Tells the worker which files came before it. On a first visit the page asks for its files before a worker can see it, and a part
 * that is kept when it is first used would then count as never used. Some files are still on their way when the worker begins, so
 * the browser tells of those that are here (`buffered`) and then of each that arrives.
 */
function tellEarlyFiles({
  workers,
  createFileObserver,
  messages,
}: Pick<AppVersionsOptions, "workers" | "createFileObserver" | "messages">): void {
  const observe = ({ timeStamp }: Event): void => {
    createFileObserver((list) => {
      // The worker has seen every later request itself.
      const early = list.getEntries().filter(({ startTime }) => startTime < timeStamp);
      if (early.length === 0) return;
      workers.controller?.postMessage([messages.keepUsed, ...early.map(({ name }) => name)]);
    }).observe({ type: "resource", buffered: true });
  };
  workers.addEventListener("controllerchange", observe, { once: true });
}

/**
 * Listens for the order to load the page again, from now on. Call it before the page waits for anything: the browser hands
 * over what the worker has said so far when the first scripts have run, and what nobody hears then is lost.
 */
export function createAppVersions({
  workers,
  document,
  createFileObserver,
  location,
  now,
  messages,
}: AppVersionsOptions): AppVersions {
  const { add, callAll } = createSubscribers(reportSubscriber);
  const pause = createPause(now);
  let registration: ServiceWorkerRegistration | undefined;

  workers.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
    if (data === messages.loadAgain) location.reload();
  });
  workers.addEventListener("controllerchange", askForEverybody, { once: true });
  tellEarlyFiles({ workers, createFileObserver, messages });

  /** Asks the worker that serves this page, once one does. */
  function askForEverybody(): void {
    workers.controller?.postMessage(messages.keepForEverybody);
  }

  async function askForNewVersion(): Promise<void> {
    pause.begin();
    try {
      await registration?.update();
    } catch {
      // because there is no connection, or a release is under way: the version here goes on working, and we ask again later
    }
  }

  /** Calls back at every step of a version: kept, in use, given up. */
  function follow(worker: ServiceWorker | null): void {
    worker?.addEventListener("statechange", callAll);
  }

  async function keep(): Promise<void> {
    registration = await register(workers);
    // Also without an error: a tool can forbid all workers with a `register` that does nothing, as Playwright does.
    if (registration === undefined) return;
    askForEverybody();
    const { installing, waiting, active } = registration;
    follow(installing);
    follow(waiting);
    registration.addEventListener("updatefound", () => {
      follow(registration?.installing ?? null);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && pause.isOver()) void askForNewVersion();
    });
    callAll();
    // The browser asks by itself too when a page opens, but in its own time; this asks now. On a first visit, when none is
    // active, the newest version is being kept already.
    if (active !== null) await askForNewVersion();
  }

  return {
    // Without one in use, the one that waits is the first and not a new one: it begins by itself.
    waiting: () => (registration?.active == null ? undefined : (registration.waiting ?? undefined)),
    subscribe: add,
    use: () => registration?.waiting?.postMessage(messages.useNewVersion),
    keep,
  };
}
