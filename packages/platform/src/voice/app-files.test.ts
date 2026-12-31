// The files of our own voices as a part of the app.
import { afterEach, expect, it, vi } from "vitest";
import { readAppFiles } from "./app-files.ts";

const FILES = [
  { name: "words", bytes: 3, fingerprint: "0123456789" },
  { name: "sound", bytes: 7, fingerprint: "abcdef0123" },
] as const;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("are here from the beginning, and are read when a voice speaks", async () => {
  const read = vi.fn((address: string) => Promise.resolve(new Response(address)));
  vi.stubGlobal("fetch", read);
  const files = readAppFiles(FILES, "/voices/");
  expect(files.bytes).toBe(10);
  expect(await files.areHere()).toBe(true);
  expect(read).not.toHaveBeenCalled();
  expect(await (await files.open())?.sound.text()).toBe("/voices/sound-abcdef01.bin");
});

it("say so when one cannot be read", async () => {
  vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 404 })));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  expect(await readAppFiles(FILES, "/voices/").open()).toBeUndefined();
  expect(warn).toHaveBeenCalledOnce();
});
