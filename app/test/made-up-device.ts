// A device in Node for the service worker as it ships: with stand-ins for what the browser gives a worker, and with a
// server that a test can take away. That a browser agrees is shown by the tests in tests/e2e/shipped.
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { type Mock, vi } from "vitest";
import type { PluginOption } from "vite";
import { addServiceWorker } from "../build/offline.ts";
import { buildMadeUpApp } from "./build-app.ts";

/** The address of the made-up app. */
export const ORIGIN = "https://app.example";

/** What our worker asks for: a request as far as it looks at one. */
export interface MadeUpRequest {
  readonly url: string;
  readonly method: string;
  readonly mode: string;
  readonly integrity?: string;
  readonly signal?: AbortSignal | null;
}

/** Makes the request for a file. */
export const requestFor = (address: string, own: Partial<MadeUpRequest> = {}): MadeUpRequest => ({
  url: new URL(address, ORIGIN).href,
  method: "GET",
  mode: "cors",
  ...own,
});

/** Makes the request for a page, as a window sends it. */
export const visitTo = (address: string): MadeUpRequest =>
  requestFor(address, { mode: "navigate" });

/** Asks the server for a file, and fails when it does not come. */
type FetchFile = (request: MadeUpRequest) => Promise<unknown>;

/** A store that holds as the answer for each address the word "kept" and the address itself. */
export class MadeUpStore {
  readonly kept = new Map<string, string>();
  /** All that was ever fetched into it. */
  requests: readonly MadeUpRequest[] = [];
  readonly #fetch: FetchFile;

  /** @param fetch - When it fails for one file, none is kept. */
  constructor(fetch: FetchFile = () => Promise.resolve()) {
    this.#fetch = fetch;
  }

  async addAll(requests: readonly MadeUpRequest[]): Promise<void> {
    this.requests = [...this.requests, ...requests];
    await Promise.all(requests.map(this.#fetch));
    for (const { url } of requests) this.kept.set(url, `kept ${new URL(url).pathname}`);
  }

  match(address: string, options: { readonly ignoreSearch: boolean }): Promise<string | undefined> {
    const url = new URL(address, ORIGIN);
    if (options.ignoreSearch) url.search = "";
    return Promise.resolve(this.kept.get(url.href));
  }
}

/** The stores of a device by name, from the oldest to the newest. */
export type MadeUpStores = Map<string, MadeUpStore>;

/** Makes a text that compression cannot make smaller: it only takes back what base64 adds to the 64 bytes of each hash. */
export const makeHeavy = (hashes: number): string =>
  Array.from({ length: hashes }, (_, index) =>
    createHash("sha512").update(String(index)).digest("base64"),
  ).join("");

/** Builds the smallest app with these files and plugins, and returns its worker. */
export async function buildWorker(
  files: Readonly<Record<string, string>> = {},
  plugins: readonly PluginOption[] = [],
): Promise<string> {
  const built = await buildMadeUpApp({ plugins: [...plugins, addServiceWorker()], files });
  return built.get("service-worker.js") ?? "";
}

/** A running worker, and what a test sees of its browser. */
export interface RunningWorker {
  readonly stores: MadeUpStores;
  readonly claim: Mock<() => Promise<void>>;
  readonly skipWaiting: Mock<() => Promise<void>>;
  /** The one open window. It hears what the worker says to it. */
  readonly window: { readonly postMessage: Mock<(word: unknown) => void> };
  readonly matchAll: Mock<() => Promise<readonly RunningWorker["window"][]>>;
  /** The server, for a file that is asked for and for one that is to be kept. */
  readonly fetch: Mock<(request: MadeUpRequest) => Promise<string>>;
  /** Sends an event and returns what the worker asks the browser to wait for, or to answer with. */
  readonly send: (
    name: string,
    own?: { readonly request?: MadeUpRequest; readonly data?: unknown },
  ) => unknown;
}

/** Fails when the signal of a request ends, as the request itself does in a browser. */
const failAtEnd = ({ signal }: MadeUpRequest): Promise<never> =>
  new Promise((_, reject) => {
    signal?.addEventListener("abort", () => {
      reject(new DOMException("The time is up", "TimeoutError"));
    });
  });

/** Does what `AbortSignal.timeout` does, with the clock that a test can stop. */
function endAfter(wait: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => {
    controller.abort();
  }, wait);
  return controller.signal;
}

/** Runs a worker on a device that holds these stores. */
export function runWorker(
  code: string,
  stores: MadeUpStores = new Map<string, MadeUpStore>(),
): RunningWorker {
  type Listener = (event: object) => void;
  const listeners = new Map<string, Listener>();
  const claim: RunningWorker["claim"] = vi.fn(() => Promise.resolve());
  const skipWaiting: RunningWorker["skipWaiting"] = vi.fn(() => Promise.resolve());
  const window: RunningWorker["window"] = { postMessage: vi.fn() };
  const matchAll: RunningWorker["matchAll"] = vi.fn(() => Promise.resolve([window]));
  const fetch: RunningWorker["fetch"] = vi.fn(({ url }) => Promise.resolve(`network ${url}`));
  runInNewContext(code, {
    URL,
    fetch,
    AbortSignal: { timeout: endAfter },
    Request: function (address: string, options: object) {
      return requestFor(address, options);
    },
    caches: {
      open: (name: string) => {
        const ask: FetchFile = (request) => Promise.race([fetch(request), failAtEnd(request)]);
        const store = stores.get(name) ?? new MadeUpStore(ask);
        stores.set(name, store);
        return Promise.resolve(store);
      },
      match: (
        address: string,
        options: { readonly cacheName: string; readonly ignoreSearch: boolean },
      ) => stores.get(options.cacheName)?.match(address, options) ?? Promise.resolve(undefined),
      keys: () => Promise.resolve([...stores.keys()]),
      delete: (name: string) => Promise.resolve(stores.delete(name)),
    },
    self: {
      location: { origin: ORIGIN },
      clients: { claim, matchAll },
      skipWaiting,
      addEventListener: (name: string, listener: Listener) => listeners.set(name, listener),
    },
  });

  const send: RunningWorker["send"] = (name, own = {}) => {
    let outcome: unknown;
    const take = (given: unknown): void => {
      outcome = given;
    };
    listeners.get(name)?.({ ...own, waitUntil: take, respondWith: take });
    return outcome;
  };
  return { stores, claim, skipWaiting, window, matchAll, fetch, send };
}
