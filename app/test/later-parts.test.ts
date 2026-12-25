// The parts that are kept when they are first used: what the service worker does with them on a made-up device. How the build
// sets them apart: later-parts-build.test.ts. The same in a browser: tests/e2e/shipped/later-parts.spec.ts.
import { createHash } from "node:crypto";
import { INTERNAL_ID } from "@app/core/contracts";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { keepLater } from "../build/later-parts.ts";
import { NOT_KEPT_NOTE } from "../build/addresses.ts";
import { VERSION_MESSAGES } from "../src/version-messages.ts";
import {
  buildWorker,
  type MadeUpRequest,
  type MadeUpStores,
  ORIGIN,
  requestFor,
  type RunningWorker,
  runWorker,
  visitTo,
} from "./made-up-device.ts";

const PAGE = '<!doctype html><html lang="en"><head></head><body>A page</body></html>';
/** An app with a font of two files, a text of two pages beside it, and the note that stands in for these. */
const FILES = {
  "public/fonts/latin.woff2": "latin",
  "public/fonts/cyrillic.woff2": "cyrillic",
  "public/terms/index.html": PAGE,
  "public/terms/bg/index.html": PAGE,
  [`public${NOT_KEPT_NOTE}index.html`]: PAGE,
};
const PARTS = [
  keepLater({ name: "font", files: /^\/fonts\// }),
  keepLater({ name: "terms", files: /^\/terms\// }),
];
const LATIN = requestFor("/fonts/latin.woff2");
const CYRILLIC = requestFor("/fonts/cyrillic.woff2");

/** Builds a version of that app. */
const buildVersion = (changed: Readonly<Record<string, string>> = {}): Promise<string> =>
  buildWorker({ ...FILES, ...changed }, PARTS);

/** Runs a version on a device until it serves the app, from its first visit or after the version before. */
async function runVersion(code: string, stores?: MadeUpStores) {
  const worker = runWorker(code, stores);
  await worker.send("install");
  await worker.send("activate");
  worker.fetch.mockClear();
  return worker;
}

/** Takes the connection away. */
const cutOff = ({ fetch }: RunningWorker): void => {
  fetch.mockRejectedValue(new TypeError("Failed to fetch"));
};

/** Lists the stores of a later part. */
const storesOf = (stores: MadeUpStores, part: string): readonly string[] =>
  [...stores.keys()].filter((name) => name.startsWith(`${INTERNAL_ID}:part:${part}:`));

/** Takes a file out of the store of a part, as a browser that is ended in the middle may leave it. */
function loseFile({ stores }: RunningWorker, part: string, { url }: MadeUpRequest): void {
  const [name = ""] = storesOf(stores, part);
  expect(stores.get(name)?.kept.delete(url)).toBe(true);
}

describe("a part that was never used", () => {
  it("costs nothing at the first visit", async () => {
    const { stores } = await runVersion(await buildVersion());
    const kept = [...stores.values()].flatMap(({ requests }) => requests.map(({ url }) => url));
    expect(kept).toContain(`${ORIGIN}/`);
    expect(kept.filter((url) => /fonts|terms/.test(url))).toEqual([]);
    expect(stores.size).toBe(1);
  });

  it("without a connection fails as a file, and as a page says that it is not here", async () => {
    const worker = await runVersion(await buildVersion());
    cutOff(worker);
    await expect(worker.send("fetch", { request: LATIN })).rejects.toThrow("Failed to fetch");
    for (const address of ["/terms/", "/terms", "/terms/?from=store"]) {
      const answer = await worker.send("fetch", { request: visitTo(address) });
      expect(answer, address).toBe(`kept ${NOT_KEPT_NOTE}`);
    }
    expect(await worker.send("fetch", { request: visitTo("/other") })).toBe("kept /");
  });
});

describe("a part that everybody needs", () => {
  const buildWithTerms = (): Promise<string> =>
    buildWorker(FILES, [
      keepLater({ name: "font", files: /^\/fonts\// }),
      keepLater({ name: "terms", files: /^\/terms\//, isForEverybody: true }),
    ]);

  it("is not in the first visit, comes once the page asks, and then opens without a connection", async () => {
    const worker = await runVersion(await buildWithTerms());
    expect(storesOf(worker.stores, "terms")).toEqual([]);
    await worker.send("message", { data: VERSION_MESSAGES.keepForEverybody });
    cutOff(worker);
    expect(await worker.send("fetch", { request: visitTo("/terms/") })).toBe("kept /terms/");
    expect(storesOf(worker.stores, "font")).toEqual([]);
  });

  it("is fetched again at the next start when it did not come, and not when it is here", async () => {
    const worker = await runVersion(await buildWithTerms());
    const ask = () => worker.send("message", { data: VERSION_MESSAGES.keepForEverybody });
    worker.fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await ask();
    worker.fetch.mockReset().mockResolvedValue("network");
    await ask();
    expect(worker.fetch).toHaveBeenCalledTimes(2);
    await ask();
    expect(worker.fetch).toHaveBeenCalledTimes(2);
  });
});

describe("a part that is used", () => {
  it("is kept with all its files, each fetched once and with its hash, and opens without a connection", async () => {
    const worker = await runVersion(await buildVersion());
    // Two at the same moment, as a page with Latin and Cyrillic letters asks.
    const answers = [LATIN, CYRILLIC].map((request) => worker.send("fetch", { request }));
    expect(await Promise.all(answers)).toEqual([
      "kept /fonts/latin.woff2",
      "kept /fonts/cyrillic.woff2",
    ]);
    const hash = createHash("sha256").update("latin").digest("base64");
    expect(worker.fetch).toHaveBeenCalledTimes(2);
    expect(worker.fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: LATIN.url, cache: "reload", integrity: `sha256-${hash}` }),
    );
    cutOff(worker);
    expect(await worker.send("fetch", { request: LATIN })).toBe("kept /fonts/latin.woff2");
    expect(await worker.send("fetch", { request: visitTo("/terms/") })).toBe(
      `kept ${NOT_KEPT_NOTE}`,
    );
  });

  it("as a page opens without a connection also without its last slash", async () => {
    const worker = await runVersion(await buildVersion());
    await worker.send("fetch", { request: visitTo("/terms/") });
    cutOff(worker);
    expect(await worker.send("fetch", { request: visitTo("/terms") })).toBe("kept /terms/");
  });

  it("before the worker was there is kept when the window tells of it", async () => {
    const worker = await runVersion(await buildVersion());
    const loaded = [`${ORIGIN}/assets/a.js`, LATIN.url];
    await worker.send("message", { data: [VERSION_MESSAGES.keepUsed, ...loaded] });
    cutOff(worker);
    expect(await worker.send("fetch", { request: CYRILLIC })).toBe("kept /fonts/cyrillic.woff2");
    expect(storesOf(worker.stores, "terms")).toEqual([]);
  });

  it("is not kept when one file does not come; the reader has the other, and the next use tries again", async () => {
    const worker = await runVersion(await buildVersion());
    worker.fetch.mockImplementation((request) =>
      request.url === CYRILLIC.url
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve("network"),
    );
    expect(await worker.send("fetch", { request: LATIN })).toBe("network");
    expect([...worker.stores.values()].at(-1)?.kept.size).toBe(0);

    worker.fetch.mockResolvedValue("network");
    expect(await worker.send("fetch", { request: LATIN })).toBe("kept /fonts/latin.woff2");
  });

  it.each([
    ["first", CYRILLIC, LATIN],
    ["second", LATIN, CYRILLIC],
  ])(
    "is fetched again when a browser that was ended has not kept its %s file",
    async (_, lost, left) => {
      const worker = await runVersion(await buildVersion());
      await worker.send("fetch", { request: LATIN });
      loseFile(worker, "font", lost);
      cutOff(worker);
      await expect(worker.send("fetch", { request: left })).rejects.toThrow("Failed to fetch");
      worker.fetch.mockResolvedValue("network");
      expect(await worker.send("fetch", { request: lost })).toBe(
        `kept ${new URL(lost.url).pathname}`,
      );
    },
  );

  it("gives the note, and not one of its pages, while another page is missing", async () => {
    const worker = await runVersion(await buildVersion());
    await worker.send("fetch", { request: visitTo("/terms/") });
    loseFile(worker, "terms", visitTo("/terms/bg/"));
    cutOff(worker);
    expect(await worker.send("fetch", { request: visitTo("/terms/") })).toBe(
      `kept ${NOT_KEPT_NOTE}`,
    );
  });

  it("comes from the network when the device has no room for it", async () => {
    const worker = await runVersion(await buildVersion());
    vi.spyOn(worker.stores, "set").mockImplementation(() => {
      throw new DOMException("The disk is full", "QuotaExceededError");
    });
    expect(await worker.send("fetch", { request: LATIN })).toBe(`network ${LATIN.url}`);
  });
});

describe("after an update", () => {
  /** Runs a version in which both parts were used, and returns what it leaves on the device. */
  async function useBoth(): Promise<MadeUpStores> {
    const worker = await runVersion(await buildVersion());
    await worker.send("fetch", { request: LATIN });
    await worker.send("fetch", { request: visitTo("/terms/") });
    return worker.stores;
  }

  it("a part that is the same is not fetched again, and opens without a connection", async () => {
    const stores = await useBoth();
    const before = storesOf(stores, "font");
    const worker = runWorker(await buildVersion({ "main.ts": "document.title = 'new';" }), stores);
    await worker.send("install");
    expect(worker.fetch).not.toHaveBeenCalledWith(expect.objectContaining({ url: LATIN.url }));
    await worker.send("activate");
    expect(storesOf(stores, "font")).toEqual(before);
    cutOff(worker);
    expect(await worker.send("fetch", { request: CYRILLIC })).toBe("kept /fonts/cyrillic.woff2");
  });

  it("a used part that has changed comes with the update, in a store of its own, and the old one goes", async () => {
    const stores = await useBoth();
    const [old = ""] = storesOf(stores, "font");
    const worker = runWorker(await buildVersion({ "public/fonts/latin.woff2": "new" }), stores);
    await worker.send("install");
    expect(storesOf(stores, "font")).toHaveLength(2); // the windows of the old version may still ask for the old one
    await worker.send("activate");
    expect(storesOf(stores, "font")).toEqual([expect.not.stringContaining(old)]);
    cutOff(worker);
    expect(await worker.send("fetch", { request: LATIN })).toBe("kept /fonts/latin.woff2");
  });

  it("a changed part that did not come stops no update, and never answers with its old files", async () => {
    const stores = await useBoth();
    const worker = runWorker(await buildVersion({ "public/fonts/latin.woff2": "new" }), stores);
    worker.fetch.mockImplementation(({ url }) =>
      url === LATIN.url
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve("network"),
    );
    await worker.send("install");
    await expect(worker.send("fetch", { request: LATIN })).rejects.toThrow("Failed to fetch");
    await worker.send("activate");
    worker.fetch.mockResolvedValue("network");
    expect(await worker.send("fetch", { request: LATIN })).toBe("kept /fonts/latin.woff2");
  });

  it("a changed part that stalls holds back no update, and is fetched anew at its next use", async () => {
    const stores = await useBoth();
    const worker = runWorker(await buildVersion({ "public/fonts/latin.woff2": "new" }), stores);
    worker.fetch.mockImplementation(({ url }) =>
      url === LATIN.url ? new Promise(() => undefined) : Promise.resolve("network"),
    );
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const installed = vi.fn();
    void Promise.resolve(worker.send("install")).then(installed);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(installed).not.toHaveBeenCalled(); // a slow connection gets its time
    await vi.advanceTimersByTimeAsync(20_000);
    expect(installed).toHaveBeenCalled();
    await worker.send("activate");
    worker.fetch.mockResolvedValue("network");
    expect(await worker.send("fetch", { request: LATIN })).toBe("kept /fonts/latin.woff2");
  });

  it("a part that no version names any more goes", async () => {
    const first = await runVersion(await buildVersion());
    await first.send("fetch", { request: LATIN });
    const withoutFont = await buildWorker(FILES, PARTS.slice(1));
    const worker = await runVersion(withoutFont, first.stores);
    expect(storesOf(worker.stores, "font")).toEqual([]);
  });

  it("a part that was never used is not fetched, also when the name of a used one begins like its own", async () => {
    const parts = [
      keepLater({ name: "font", files: /latin/ }),
      keepLater({ name: "font-slanted", files: /cyrillic/ }),
    ];
    const first = await runVersion(await buildWorker(FILES, parts));
    await first.send("fetch", { request: CYRILLIC });
    const next = await buildWorker({ ...FILES, "public/fonts/latin.woff2": "new" }, parts);
    const worker = await runVersion(next, first.stores);
    expect(storesOf(worker.stores, "font")).toEqual([]);
    expect(storesOf(worker.stores, "font-slanted")).toHaveLength(1);
  });

  it("a part goes also when it was first used while the new version was already waiting", async () => {
    const old = await runVersion(await buildVersion());
    const next = runWorker(await buildVersion({ "public/fonts/latin.woff2": "new" }), old.stores);
    await next.send("install");
    await old.send("fetch", { request: LATIN });
    const [left] = storesOf(old.stores, "font");
    await next.send("activate");
    expect([...next.stores.keys()]).not.toContain(left);
  });

  it("what a still newer version has fetched stays", async () => {
    const stores = await useBoth();
    const next = runWorker(await buildVersion({ "main.ts": "document.title = 'new';" }), stores);
    await next.send("install");
    const newest = runWorker(await buildVersion({ "public/fonts/latin.woff2": "newest" }), stores);
    await newest.send("install");
    await next.send("activate");
    expect(storesOf(stores, "font")).toHaveLength(2);
  });

  it("what a still newer version has found here and did not fetch stays too", async () => {
    const stores = await useBoth();
    const next = runWorker(await buildVersion({ "public/fonts/latin.woff2": "new" }), stores);
    await next.send("install");
    // The newest has the font of the first version again.
    const newest = runWorker(await buildVersion({ "main.ts": "document.title = 'new';" }), stores);
    await newest.send("install");
    await next.send("activate");
    await newest.send("activate");
    expect(storesOf(stores, "font")).toHaveLength(1);
    cutOff(newest);
    expect(await newest.send("fetch", { request: LATIN })).toBe("kept /fonts/latin.woff2");
  });
});
