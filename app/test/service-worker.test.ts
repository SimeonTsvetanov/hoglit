// The service worker as it ships, run in Node with stand-ins for what the browser gives it. That a browser agrees is
// shown by tests/e2e/shipped/offline.spec.ts.
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { INTERNAL_ID } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { addServiceWorker } from "../build/offline.ts";
import { buildMadeUpApp } from "./build-app.ts";

const ORIGIN = "https://app.example";

/** What our worker asks for: a request as far as it looks at one. */
interface MadeUpRequest {
  readonly url: string;
  readonly method: string;
  readonly mode: string;
  readonly integrity?: string;
}

const requestFor = (address: string, own: Partial<MadeUpRequest> = {}): MadeUpRequest => ({
  url: new URL(address, ORIGIN).href,
  method: "GET",
  mode: "cors",
  ...own,
});
const visitTo = (address: string): MadeUpRequest => requestFor(address, { mode: "navigate" });

/** A store that holds the address itself as the answer. */
class MadeUpStore {
  readonly kept = new Map<string, string>();
  requests: readonly MadeUpRequest[] = [];

  addAll(requests: readonly MadeUpRequest[]): Promise<void> {
    this.requests = requests;
    for (const { url } of requests) this.kept.set(url, `kept ${new URL(url).pathname}`);
    return Promise.resolve();
  }

  match(
    request: MadeUpRequest | string,
    options?: { readonly ignoreSearch: boolean },
  ): Promise<string | undefined> {
    const address = new URL(typeof request === "string" ? request : request.url, ORIGIN);
    if (options?.ignoreSearch === true) address.search = "";
    return Promise.resolve(this.kept.get(address.href));
  }
}

/** Builds the smallest app and returns its worker. */
async function buildWorker(files: Readonly<Record<string, string>> = {}): Promise<string> {
  const built = await buildMadeUpApp({ plugins: [addServiceWorker()], files });
  return built.get("service-worker.js") ?? "";
}

/** The newer builds that a browser holds beside a worker, as far as a worker looks at them. */
interface NewerBuilds {
  readonly installing: object | null;
  readonly waiting: object | null;
}

/** Runs a worker on a device that holds these stores. */
function runWorker(
  code: string,
  stores = new Map<string, MadeUpStore>(),
  registration: NewerBuilds = { installing: null, waiting: null },
) {
  type Listener = (event: object) => void;
  const listeners = new Map<string, Listener>();
  const claim = vi.fn(() => Promise.resolve());
  const fetch = vi.fn((request: MadeUpRequest) => Promise.resolve(`network ${request.url}`));
  runInNewContext(code, {
    URL,
    fetch,
    Request: function (address: string, options: object) {
      return requestFor(address, options);
    },
    caches: {
      open: (name: string) => {
        const store = stores.get(name) ?? new MadeUpStore();
        stores.set(name, store);
        return Promise.resolve(store);
      },
      keys: () => Promise.resolve([...stores.keys()]),
      delete: (name: string) => Promise.resolve(stores.delete(name)),
    },
    self: {
      location: { origin: ORIGIN },
      clients: { claim },
      registration,
      addEventListener: (name: string, listener: Listener) => listeners.set(name, listener),
    },
  });

  /** Sends an event and returns what the worker asks the browser to wait for, or to answer with. */
  const send = (name: string, request?: MadeUpRequest): unknown => {
    let outcome: unknown;
    const take = (given: unknown): void => {
      outcome = given;
    };
    listeners.get(name)?.({ request, waitUntil: take, respondWith: take });
    return outcome;
  };
  return { stores, claim, fetch, send };
}

/** Runs the worker of the smallest app after its first install. */
async function runInstalled() {
  const worker = runWorker(await buildWorker());
  await worker.send("install");
  return worker;
}

describe("install", () => {
  it("keeps every built and every copied file under one name of our own, the page as /", async () => {
    const { stores } = await runInstalled();
    const [[name, store] = []] = stores;
    expect(stores.size).toBe(1);
    expect(name).toMatch(new RegExp(`^${INTERNAL_ID}:[0-9a-f]{12}$`));
    const addresses = store?.requests.map(({ url }) => new URL(url).pathname);
    expect(addresses).toEqual([
      expect.stringMatching(/^\/assets\/index-.*\.js$/),
      "/",
      "/pictures/pen.svg",
    ]);
  });

  it("leaves out the icons that only the phone asks for", async () => {
    const files = { "public/icons/icon-192.png": "a picture" };
    expect(await buildWorker(files)).toBe(await buildWorker());
  });

  it("writes the name of a file as a browser asks for it", async () => {
    const files = { "public/a#b?c d@é.svg": "<svg/>" };
    const { stores, send } = runWorker(await buildWorker(files));
    await send("install");
    const [store] = stores.values();
    expect([...(store?.kept.keys() ?? [])]).toContain(`${ORIGIN}/a%23b%3Fc%20d@%C3%A9.svg`);
  });

  it("asks for each file past the browser's cache and with the hash of its content", async () => {
    const { stores } = await runInstalled();
    const pen = [...stores.values()][0]?.requests.at(-1);
    const hash = createHash("sha256").update("<svg/>").digest("base64");
    expect(pen).toMatchObject({ cache: "reload", integrity: `sha256-${hash}` });
  });

  it("has the hash of each file as it ships, also where Vite adds to a script last of all", async () => {
    // For a part with a style of its own Vite writes the address of the style into the script that opens the part.
    const built = await buildMadeUpApp({
      plugins: [addServiceWorker()],
      files: {
        "main.ts": 'void import("./part.ts");',
        "part.ts": 'import "./part.css"; document.title = "part";',
        "part.css": "p { margin: 0 }",
      },
    });
    const worker = runWorker(built.get("service-worker.js") ?? "");
    await worker.send("install");
    const requests = [...worker.stores.values()][0]?.requests ?? [];
    const scripts = requests.filter(({ url }) => url.endsWith(".js"));
    expect(scripts).toHaveLength(2);
    for (const { url, integrity } of scripts) {
      const content = built.get(new URL(url).pathname.slice(1)) ?? "";
      const hash = createHash("sha256").update(content).digest("base64");
      expect(integrity, url).toBe(`sha256-${hash}`);
    }
  });

  it("gives another build a store of its own, and the same build the same one", async () => {
    const nameOf = async (
      files?: Readonly<Record<string, string>>,
    ): Promise<string | undefined> => {
      const worker = runWorker(await buildWorker(files));
      await worker.send("install");
      return [...worker.stores.keys()][0];
    };
    const name = await nameOf();
    expect(await nameOf()).toBe(name);
    expect(await nameOf({ "main.ts": "document.title = 'another';" })).not.toBe(name);
    expect(await nameOf({ "public/pictures/pen.svg": "<svg></svg>" })).not.toBe(name);
  });
});

describe("activate", () => {
  it("removes the stores of older builds, no other, and takes over the open page", async () => {
    const stores = new Map([
      [`${INTERNAL_ID}:old`, new MadeUpStore()],
      ["somebody-else", new MadeUpStore()],
    ]);
    const worker = runWorker(await buildWorker(), stores);
    await worker.send("install");
    expect(stores.size).toBe(3); // the old one stays as long as a window may need it
    await worker.send("activate");
    expect([...stores.keys()]).toEqual([
      "somebody-else",
      expect.stringMatching(new RegExp(`^${INTERNAL_ID}:[0-9a-f]{12}$`)),
    ]);
    expect(worker.claim).toHaveBeenCalledOnce();
  });

  it.each([
    ["is still being kept", { installing: {}, waiting: null }],
    ["waits already", { installing: null, waiting: {} }],
  ])("removes nothing while a newer build %s, and takes over the page", async (_, newer) => {
    const names = [`${INTERNAL_ID}:old`, `${INTERNAL_ID}:newer`];
    const stores = new Map(names.map((name) => [name, new MadeUpStore()]));
    const worker = runWorker(await buildWorker(), stores, newer);
    await worker.send("install");
    await worker.send("activate");
    expect([...stores.keys()]).toEqual(expect.arrayContaining(names));
    expect(worker.claim).toHaveBeenCalledOnce();
  });

  it("keeps the store of a build that begins while the stores are being listed", async () => {
    const newer = `${INTERNAL_ID}:newer`;
    const stores = new Map<string, MadeUpStore>();
    const registration: { installing: object | null; waiting: null } = {
      installing: null,
      waiting: null,
    };
    vi.spyOn(stores, "keys").mockImplementationOnce(() => {
      registration.installing = {};
      stores.set(newer, new MadeUpStore());
      return new Map(stores).keys();
    });
    await runWorker(await buildWorker(), stores, registration).send("activate");
    expect(stores.has(newer)).toBe(true);
  });
});

describe("fetch", () => {
  it.each([
    ["the page", visitTo("/")],
    ["the page with a question mark", visitTo("/?from=shortcut")],
  ])("answers %s without the network", async (_, request) => {
    const { send, fetch } = await runInstalled();
    expect(await send("fetch", request)).toBe("kept /");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("lets the network answer for an address that is not kept", async () => {
    const { send } = await runInstalled();
    expect(await send("fetch", visitTo("/robots.txt"))).toBe(`network ${ORIGIN}/robots.txt`);
  });

  it("without a connection finds a page beside the app, with its last slash and without it", async () => {
    const page = '<!doctype html><html lang="en"><head></head><body>Kept</body></html>';
    const { send, fetch } = runWorker(await buildWorker({ "public/privacy/index.html": page }));
    await send("install");
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await send("fetch", visitTo("/privacy/"))).toBe("kept /privacy/");
    expect(await send("fetch", visitTo("/privacy"))).toBe("kept /privacy/");
    expect(await send("fetch", visitTo("/privacy?from=store"))).toBe("kept /privacy/");
  });

  it("without a connection opens the app at a wrong address, and gives no page for a missing file", async () => {
    const { send, fetch } = await runInstalled();
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await send("fetch", visitTo("/wrong"))).toBe("kept /");
    expect(await send("fetch", visitTo(`${ORIGIN}//`))).toBe("kept /");
    await expect(send("fetch", requestFor("/assets/gone.js"))).rejects.toThrow("Failed to fetch");
  });

  it.each([
    ["another origin", requestFor("https://other.example/a.js")],
    ["what is sent, not asked for", requestFor("/", { method: "POST" })],
  ])("stays out of %s", async (_, request) => {
    const { send, fetch } = await runInstalled();
    expect(await send("fetch", request)).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("the weight of the kept files", () => {
  it("stops the build above the limit and names the heaviest file first", async () => {
    // Hashes, because nothing makes them smaller: compression only takes back what base64 adds to their 64 bytes.
    const hashes = Array.from({ length: 4700 }, (_, i) => createHash("sha512").update(String(i)));
    const files = { "public/heavy.txt": hashes.map((hash) => hash.digest("base64")).join("") };
    const build = buildMadeUpApp({ plugins: [addServiceWorker()], files });
    await expect(build).rejects.toThrow(
      /weigh 3\d\d\.\d KB, more than 300\.0 KB\. The heaviest: \/heavy\.txt 3\d\d\.\d KB, .*Make them smaller/,
    );
  });
});
