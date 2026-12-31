// The files of our own voices on their way to the device, over a server and a store that are made up.
import { INTERNAL_ID } from "@app/core/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FileQuestion } from "../net/index.ts";
import { keepFiles } from "./kept-files.ts";
import { addressOfFile, type VoiceFile } from "./voice-file.ts";

const HOME = "https://app.example.com/";

async function fileOf<Name extends string>(name: Name, content: string): Promise<VoiceFile<Name>> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
  return {
    name,
    bytes: content.length,
    fingerprint: Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join(""),
  };
}
const FILES = [await fileOf("words", "one"), await fileOf("sound", "seven..")] as const;
const CONTENTS = new Map([
  [`/voices/${addressOfFile(FILES[0])}`, "one"],
  [`/voices/${addressOfFile(FILES[1])}`, "seven.."],
]);

/** The stores of a browser, as far as they are used here. */
function createStores() {
  const stores = new Map<string, Map<string, Response>>();
  const storeOf = (kept: Map<string, Response>) => ({
    keys: () => Promise.resolve([...kept.keys()].map((url) => ({ url }))),
    match: (address: string) => Promise.resolve(kept.get(new URL(address, HOME).href)?.clone()),
    put: (address: string, response: Response) => {
      kept.set(new URL(address, HOME).href, response);
      return Promise.resolve();
    },
    delete: ({ url }: { readonly url: string }) => Promise.resolve(kept.delete(url)),
  });
  return {
    names: () => [...stores.keys()],
    has: (name: string) => Promise.resolve(stores.has(name)),
    open: (name: string) => {
      const kept = stores.get(name) ?? new Map<string, Response>();
      stores.set(name, kept);
      return Promise.resolve(storeOf(kept));
    },
    delete: (name: string) => Promise.resolve(stores.delete(name)),
  };
}

function createBench(files: readonly VoiceFile<"words" | "sound">[] = FILES) {
  const stores = createStores();
  const bringFile = vi.fn(({ address, onProgress, signal }: FileQuestion) => {
    if (signal?.aborted) return Promise.resolve({ ok: true as const, value: undefined });
    const content = CONTENTS.get(address) ?? "";
    onProgress?.(content.length, content.length);
    return Promise.resolve({ ok: true as const, value: new Blob([content]) });
  });
  const tools = { folder: "/voices/", bringFile, stores: stores as unknown as CacheStorage };
  const kept = keepFiles(files, tools);
  const bring = (signal = new AbortController().signal, onProgress = vi.fn()) =>
    kept.bring({ onProgress, signal });
  return { stores, bringFile, tools, kept, bring };
}

beforeEach(() => {
  vi.stubGlobal("location", new URL(HOME));
});

describe("the files of our own voices", () => {
  it("are fetched once, and lie in a store that the service worker does not clear", async () => {
    const { kept, bring, bringFile, stores } = createBench();
    expect(await kept.areHere()).toBe(false);
    expect(stores.names()).toEqual([]); // only to ask makes no store
    const onProgress = vi.fn();
    expect(await bring(undefined, onProgress)).toEqual({ ok: true, value: true });
    expect(onProgress.mock.calls).toEqual([[0.3], [1]]);
    expect(stores.names()).toEqual([`${INTERNAL_ID}-voices`]);
    expect(await kept.areHere()).toBe(true);
    await bring();
    expect(bringFile).toHaveBeenCalledTimes(2);
    expect(await (await kept.open())?.sound.text()).toBe("seven..");
  });

  it("go on behind the last whole one after they were stopped", async () => {
    const { kept, bring, bringFile } = createBench();
    const stop = new AbortController();
    const stopped = bring(
      stop.signal,
      vi.fn(() => {
        stop.abort();
      }),
    );
    expect(await stopped).toEqual({ ok: true, value: false });
    expect(await kept.areHere()).toBe(false);
    expect(await kept.open()).toBeUndefined();
    expect(await bring()).toEqual({ ok: true, value: true });
    expect(bringFile.mock.calls.filter(([{ address }]) => address.includes("words"))).toHaveLength(
      1,
    );
  });

  it("are not kept when they are other ones than the app names", async () => {
    const wrong = { ...FILES[0], fingerprint: `${FILES[0].fingerprint.slice(0, 8)}0` };
    const { kept, bring } = createBench([wrong]);
    expect(await bring()).toMatchObject({ error: { code: "VOICES_CHANGED" } });
    expect(await kept.areHere()).toBe(false);
  });

  it("make room for those of a newer version", async () => {
    const { tools, bring } = createBench();
    await bring();
    const newer = keepFiles([FILES[0]], tools);
    await newer.bring({ onProgress: vi.fn(), signal: new AbortController().signal });
    expect(await keepFiles([FILES[1]], tools).areHere()).toBe(false);
  });

  it("go when the reader wants it", async () => {
    const { kept, bring, stores } = createBench();
    await bring();
    await kept.remove();
    expect(stores.names()).toEqual([]);
  });

  it("tell when the device has no room, or gives the page no store", async () => {
    const { tools, bring, stores } = createBench();
    const way = { onProgress: vi.fn(), signal: new AbortController().signal };
    const without = keepFiles(FILES, { ...tools, stores: undefined });
    expect(await without.bring(way)).toMatchObject({ error: { code: "VOICES_NOT_KEPT" } });
    stores.open = () => Promise.reject(new DOMException("Full", "QuotaExceededError"));
    expect(await bring()).toMatchObject({ error: { code: "VOICES_NOT_KEPT" } });
  });
});
