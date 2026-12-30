// The body for the Android app: which file comes through Kotlin, and what its answers become.
import { beforeEach, expect, it, vi } from "vitest";
import { type BringBridge, createAndroidNet } from "./android.ts";
import type { NetPort } from "./port.ts";

const BOOK = "https://www.gutenberg.org/ebooks/11.epub3.images";
const LIST = "https://archive.org/metadata/made-up";

const nativePromise = vi.fn<BringBridge["nativePromise"]>();
const nativeCallback = vi.fn<BringBridge["nativeCallback"]>();
const look = vi.fn<NetPort["look"]>();
const web = { look } as unknown as NetPort; // the others are only handed on
const wait = vi.fn<(milliseconds: number) => Promise<void>>();
const net = createAndroidNet({ nativePromise, nativeCallback }, web, {
  isOffline: () => false,
  wait,
});

beforeEach(() => {
  vi.resetAllMocks();
  nativePromise.mockResolvedValue(undefined);
});

/** Lets Kotlin say these, one after the other. */
const answerWith = (
  ...told: readonly Parameters<Parameters<BringBridge["nativeCallback"]>[3]>[0][]
) => {
  nativeCallback.mockImplementation((_plugin, _method, _options, hear) => {
    told.forEach(hear);
  });
};

it("asks as a browser does, and only a file comes through Kotlin", async () => {
  look.mockResolvedValue({ ok: true, value: { status: 200, body: {} } });
  expect(await net.look(LIST)).toEqual({ ok: true, value: { status: 200, body: {} } });
  expect(look).toHaveBeenCalledExactlyOnceWith(LIST);
  expect(nativeCallback).not.toHaveBeenCalled();
});

it("brings a file, tells how far it is, and leaves no copy", async () => {
  answerWith({ loaded: 3, whole: 6 }, { loaded: 6, whole: -1 }, { address: "/_capacitor_file_/b" });
  vi.stubGlobal("fetch", () => Promise.resolve(new Response("a book")));
  const heard = vi.fn();
  const brought = await net.bring({ address: BOOK, maxSize: 9, onProgress: heard });
  expect(brought.ok && (await brought.value?.text())).toBe("a book");
  expect(heard.mock.calls).toEqual([
    [3, 6],
    [6, undefined],
  ]);
  expect(nativePromise).toHaveBeenLastCalledWith("Bring", "forget", {});
});

it.each([
  ["notReached", "SERVER_NOT_REACHED"],
  ["refused", "SERVER_BUSY"],
  ["tooLarge", "READER_FILE_TOO_LARGE"],
] as const)("says of %s what the reader can do", async (failure, code) => {
  answerWith({ failure });
  expect(await net.bring({ address: BOOK, maxSize: 9 })).toEqual({ ok: false, error: { code } });
});

it("stops when it is told to, and calls that no failure", async () => {
  const control = new AbortController();
  nativeCallback.mockImplementation((_plugin, _method, _options, hear) => {
    control.abort();
    hear({ failure: "stopped" });
  });
  expect(await net.bring({ address: BOOK, maxSize: 9, signal: control.signal })).toEqual({
    ok: true,
    value: undefined,
  });
  expect(nativePromise).toHaveBeenCalledWith("Bring", "stop", {});
});
