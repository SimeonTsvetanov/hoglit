// The part of a browser that knows the versions of the app, for tests in Node.
import type { VersionBrowser } from "../app-versions.ts";

/** One version, as a window sees its service worker. */
export class MadeUpWorker extends EventTarget {
  /** What the window has said to it. */
  readonly heard: unknown[] = [];
  readonly postMessage = (word: unknown): void => {
    this.heard.push(word);
  };
}

/** What the browser knows about the versions. The test is the server and the other windows. */
export class MadeUpRegistration extends EventTarget {
  active: MadeUpWorker | null = null;
  waiting: MadeUpWorker | null = null;
  installing: MadeUpWorker | null = null;
  /** How often the window has asked for a new version. */
  timesAsked = 0;
  /** What the server says to that. */
  answer: () => Promise<void> = () => Promise.resolve();

  readonly update = (): Promise<void> => {
    this.timesAsked += 1;
    return this.answer();
  };

  /** The browser has found a version and fetches its files. */
  find(): void {
    this.installing = new MadeUpWorker();
    this.dispatchEvent(new Event("updatefound"));
  }

  /** All its files are here. */
  finish(): void {
    const { installing } = this;
    this.waiting = installing;
    this.installing = null;
    installing?.dispatchEvent(new Event("statechange"));
  }

  /** It takes the place of the one before, in this window or because of another one. */
  takeOver(): void {
    const { waiting } = this;
    this.active = waiting;
    this.waiting = null;
    waiting?.dispatchEvent(new Event("statechange"));
  }
}

/** A window of the app, with its versions and its clock. */
export class MadeUpVersions {
  readonly registration = new MadeUpRegistration();
  /** How often the page was loaded again. */
  reloads = 0;
  now = 0;
  register: () => Promise<unknown> = () => Promise.resolve(this.registration);
  readonly #workers = new EventTarget();
  readonly #document = Object.assign(new EventTarget(), { visibilityState: "visible" });

  /** The side that the app sees. */
  readonly browser = {
    workers: Object.assign(this.#workers, { register: () => this.register() }),
    document: this.#document,
    location: {
      reload: () => {
        this.reloads += 1;
      },
    },
    now: () => this.now,
  } as unknown as VersionBrowser; // because a made-up registration has only what the app asks of one

  /** The worker says a word to this window. */
  say(word: unknown): void {
    this.#workers.dispatchEvent(Object.assign(new Event("message"), { data: word }));
  }

  /** The reader leaves the app, or comes back to it. */
  show(visibilityState: DocumentVisibilityState): void {
    this.#document.visibilityState = visibilityState;
    this.#document.dispatchEvent(new Event("visibilitychange"));
  }
}
