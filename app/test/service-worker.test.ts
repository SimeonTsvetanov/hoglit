// The service worker as it ships, on a made-up device: how it keeps a version, answers for it and gives way to the next.
// The parts that are kept when they are first used: later-parts.test.ts. That a browser agrees is shown by
// tests/e2e/shipped/offline.spec.ts.
import { createHash } from "node:crypto";
import { INTERNAL_ID } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { addServiceWorker } from "../build/offline.ts";
import { VERSION_MESSAGES } from "../src/version-messages.ts";
import { buildMadeUpApp } from "./build-app.ts";
import {
  buildWorker,
  makeHeavy,
  MadeUpStore,
  ORIGIN,
  requestFor,
  runWorker,
  visitTo,
} from "./made-up-device.ts";

/** Runs the worker of the smallest app after its first install. */
async function runInstalled() {
  const worker = runWorker(await buildWorker());
  await worker.send("install");
  worker.fetch.mockClear();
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
    const files = {
      "public/a#b?c d@é.svg": "<svg/>",
      "main.ts": 'document.title = new URL("./my pen é.svg", import.meta.url).href;',
      "my pen é.svg": "<svg/>",
    };
    // In the worker itself: the store of a browser would write a space as `%20` in any case.
    const worker = await buildWorker(files);
    expect(worker).toContain("/a%23b%3Fc%20d@%C3%A9.svg");
    expect(worker).toMatch(/\/assets\/my%20pen%20%C3%A9-[^/]*\.svg/);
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

/** A store of ours that holds a whole build, under a made-up name. */
function madeUpBuild(name: string): readonly [string, MadeUpStore] {
  const store = new MadeUpStore();
  store.kept.set(`${ORIGIN}/`, "kept /");
  return [`${INTERNAL_ID}:${name}`, store];
}

describe("activate", () => {
  it("removes the stores of older builds, no other, and takes over the open page", async () => {
    const stores = new Map([madeUpBuild("old"), ["somebody-else", new MadeUpStore()]]);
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

  it("leaves a newer build alone, also one that is still being kept", async () => {
    const worker = runWorker(await buildWorker());
    await worker.send("install");
    worker.stores.set(`${INTERNAL_ID}:newer`, new MadeUpStore());
    await worker.send("activate");
    expect(worker.stores.size).toBe(2);
  });

  it("has every open window loaded again that began with an older build", async () => {
    const worker = runWorker(await buildWorker(), new Map([madeUpBuild("old")]));
    await worker.send("install");
    await worker.send("activate");
    expect(worker.matchAll).toHaveBeenCalledWith({ type: "window", includeUncontrolled: true });
    expect(worker.window.postMessage).toHaveBeenCalledExactlyOnceWith(VERSION_MESSAGES.loadAgain);
  });

  it("has them loaded again also when an older store cannot be deleted", async () => {
    const stores = new Map([madeUpBuild("old")]);
    vi.spyOn(stores, "delete").mockImplementation(() => {
      throw new Error("The disk is full");
    });
    const worker = runWorker(await buildWorker(), stores);
    await worker.send("install");
    await expect(worker.send("activate")).rejects.toThrow("The disk is full");
    expect(worker.claim).toHaveBeenCalledOnce();
    expect(worker.window.postMessage).toHaveBeenCalledExactlyOnceWith(VERSION_MESSAGES.loadAgain);
  });

  it.each([
    ["on a first visit", new Map<string, MadeUpStore>()],
    ["after a first visit that kept nothing", new Map([[`${INTERNAL_ID}:old`, new MadeUpStore()]])],
  ])("%s leaves the window as it is", async (_, stores) => {
    const worker = runWorker(await buildWorker(), stores);
    await worker.send("install");
    await worker.send("activate");
    expect(worker.stores.size).toBe(1);
    expect(worker.window.postMessage).not.toHaveBeenCalled();
  });
});

describe("message", () => {
  it("has the words of every release before, whose windows are still open", () => {
    // Both sides of any other test take them from the same source, so only this one hears of a changed word.
    expect(VERSION_MESSAGES).toEqual({
      useNewVersion: "use-new-version",
      loadAgain: "load-again",
      keepUsed: "keep-used",
      keepForEverybody: "keep-for-everybody",
    });
  });

  it("lets a new build begin at once only when a window asks for it", async () => {
    const { send, skipWaiting } = await runInstalled();
    await send("message", { data: "another word" });
    expect(skipWaiting).not.toHaveBeenCalled();
    await send("message", { data: VERSION_MESSAGES.useNewVersion });
    expect(skipWaiting).toHaveBeenCalledOnce();
  });
});

describe("fetch", () => {
  it.each([
    ["the page", visitTo("/")],
    ["the page with a question mark", visitTo("/?from=shortcut")],
  ])("answers %s without the network", async (_, request) => {
    const { send, fetch } = await runInstalled();
    expect(await send("fetch", { request })).toBe("kept /");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("lets the network answer for an address that is not kept", async () => {
    const { send } = await runInstalled();
    expect(await send("fetch", { request: visitTo("/robots.txt") })).toBe(
      `network ${ORIGIN}/robots.txt`,
    );
  });

  it("without a connection finds a page beside the app, with its last slash and without it", async () => {
    const page = '<!doctype html><html lang="en"><head></head><body>Kept</body></html>';
    const { send, fetch } = runWorker(await buildWorker({ "public/privacy/index.html": page }));
    await send("install");
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await send("fetch", { request: visitTo("/privacy/") })).toBe("kept /privacy/");
    expect(await send("fetch", { request: visitTo("/privacy") })).toBe("kept /privacy/");
    expect(await send("fetch", { request: visitTo("/privacy?from=store") })).toBe("kept /privacy/");
  });

  it("without a connection opens the app at a wrong address, and gives no page for a missing file", async () => {
    const { send, fetch } = await runInstalled();
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await send("fetch", { request: visitTo("/wrong") })).toBe("kept /");
    expect(await send("fetch", { request: visitTo(`${ORIGIN}//`) })).toBe("kept /");
    await expect(send("fetch", { request: requestFor("/assets/gone.js") })).rejects.toThrow(
      "Failed to fetch",
    );
  });

  it.each([
    ["another origin", requestFor("https://other.example/a.js")],
    ["what is sent, not asked for", requestFor("/", { method: "POST" })],
  ])("stays out of %s", async (_, request) => {
    const { send, fetch } = await runInstalled();
    expect(await send("fetch", { request })).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("the weight of the kept files", () => {
  it("stops the build above the limit and names the heaviest file first", async () => {
    const files = { "public/heavy.txt": makeHeavy(5700) };
    const build = buildMadeUpApp({ plugins: [addServiceWorker()], files });
    await expect(build).rejects.toThrow(
      /weigh 3\d\d\.\d KB, more than 330\.0 KB\. The heaviest: \/heavy\.txt 3\d\d\.\d KB, .*Make them smaller/,
    );
  });
});
