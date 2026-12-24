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

/** A file that the page has loaded, and when it asked for it. */
interface MadeUpFile {
  readonly name: string;
  readonly startTime: number;
}

/** The files that a page has loaded, and the part of the browser that tells of them. */
function createLoadedFiles() {
  const loaded: MadeUpFile[] = [];
  let tell: ((files: readonly MadeUpFile[]) => void) | undefined;
  return {
    /** Stands in for a new `PerformanceObserver`. */
    createObserver: (onFiles: (list: { getEntries: () => readonly MadeUpFile[] }) => void) => ({
      observe: ({ type, buffered }: PerformanceObserverInit): void => {
        if (type !== "resource") return;
        tell = (files) => {
          onFiles({ getEntries: () => files });
        };
        if (buffered === true) tell([...loaded]);
      },
    }),
    add: (file: MadeUpFile): void => {
      loaded.push(file);
      tell?.([file]);
    },
  };
}

/** A window of the app, with its versions and its clock. */
export class MadeUpVersions {
  readonly registration = new MadeUpRegistration();
  /** How often the page was loaded again. */
  reloads = 0;
  now = 0;
  register: () => Promise<unknown> = () => Promise.resolve(this.registration);
  readonly #files = createLoadedFiles();
  readonly #workers = Object.assign(new EventTarget(), {
    register: () => this.register(),
    controller: null as MadeUpWorker | null,
  });
  readonly #document = Object.assign(new EventTarget(), { visibilityState: "visible" });

  /** The side that the app sees. */
  readonly browser = {
    workers: this.#workers,
    document: this.#document,
    createFileObserver: this.#files.createObserver,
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

  /** A file has arrived that the page had asked for before a worker answered it, or after. */
  load(name: string, asked: "before" | "after" = "before"): void {
    this.#files.add({ name, startTime: asked === "before" ? 0 : Infinity });
  }

  /** A worker begins to answer for this window. */
  serve(worker: MadeUpWorker): void {
    this.#workers.controller = worker;
    this.#workers.dispatchEvent(new Event("controllerchange"));
  }

  /** The reader leaves the app, or comes back to it. */
  show(visibilityState: DocumentVisibilityState): void {
    this.#document.visibilityState = visibilityState;
    this.#document.dispatchEvent(new Event("visibilitychange"));
  }
}
