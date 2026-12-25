// The start of the look, on a device whose two places for the choice agree, differ, or have lost one.
import { INTERNAL_ID, type ModuleContext } from "@app/core/contracts";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shellDaylight } from "../daylight/index.ts";
import { startRegistry } from "../registry/index.ts";
import { readCopy } from "./look-copy.ts";
import { chooseLook, LOOK, startLook } from "./look-store.ts";
import { shellLook } from "./module.ts";

const COPY = `${INTERNAL_ID}:look`;
const copies = new Map<string, string>();

beforeEach(() => {
  copies.clear();
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => copies.get(key) ?? null,
    setItem: (key: string, word: string) => void copies.set(key, word),
  });
});

const contextOver = (storage: StoragePort): ModuleContext =>
  startRegistry({
    modules: [platformStorage, shellDaylight, shellLook],
    bodies: [storagePort.bind(storage)],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf("shell.look");

/** Starts the look where these words are kept, and returns the words that are kept then. */
async function startWith({ copy, record }: { readonly copy?: string; readonly record?: string }) {
  if (copy !== undefined) copies.set(COPY, copy);
  const storage = createMemoryStorage();
  if (record !== undefined) await storage.change(LOOK, "app", () => ({ look: record }));
  const failure = await startLook(contextOver(storage));
  const kept = await storage.read(LOOK, "app");
  return { failure, copy: readCopy(), record: kept.ok ? kept.value?.look : "unreadable" };
}

describe("the start of the look", () => {
  it("lets the copy win when the app was closed before the record was written", async () => {
    expect(await startWith({ copy: "glass", record: "dusk" })).toEqual({
      failure: undefined,
      copy: "glass",
      record: "glass",
    });
  });

  it("also when the last choice was Automatic", async () => {
    expect(await startWith({ copy: "automatic", record: "dusk" })).toMatchObject({
      copy: "automatic",
      record: "automatic",
    });
  });

  it("brings the choice back from the record when the browser has lost the copy", async () => {
    expect(await startWith({ record: "dusk" })).toMatchObject({ copy: "dusk", record: "dusk" });
  });

  it("stores nothing for a reader who has chosen nothing", async () => {
    expect(await startWith({})).toEqual({ failure: undefined, copy: undefined, record: undefined });
  });
});

describe("a choice", () => {
  it("is in the copy at once, before the record is written", async () => {
    const context = contextOver(createMemoryStorage());
    const saving = chooseLook(context, "dusk");
    expect(readCopy()).toBe("dusk");
    expect(await saving).toMatchObject({ ok: true });
  });
});
