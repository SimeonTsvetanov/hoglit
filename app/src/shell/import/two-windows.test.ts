// Two windows of one browser over one storage. Whoever imports has the shelf to itself, so what one takes back after a
// failure is never what the other has written.
import type { Failure } from "@app/core/contracts";
import { storagePort } from "@app/platform/storage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { finishLeftImports, importBooks } from "./index.ts";
import { endAfter, endAppsOn, failAt, startOn, type Watch } from "./test/made-up-app.ts";
import { fingerprintOf, giveTale } from "./test/made-up-tales.ts";
import { COVER, createQuietDevice, SEA } from "./test/the-sea.ts";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

/** A moment in which another window could do much. */
const aWhile = () => new Promise((resolve) => setTimeout(resolve, 50));

/** Dawdles before each call, and fails the one that says "every byte is there". */
const failSlowly: Watch = async (call, run) => {
  await aWhile();
  return call === "change file" ? failAt(0)(call, run) : run();
};

describe("two windows that import at the same time", () => {
  it.each([
    ["the same file", SEA],
    ["two books with one cover", giveTale("land.tale", { title: "The land", cover: COVER })],
  ])("%s: one that fails takes nothing away from the other", async (_, other) => {
    const device = createQuietDevice();
    const failing = importBooks(startOn(device, failSlowly).context, [SEA]);
    const { context, look } = startOn(device);
    const going = importBooks(context, [other]);
    expect(await failing).toMatchObject([{ outcome: "refused" }]);
    expect(await going).toMatchObject([{ outcome: "added" }]);
    const id = await fingerprintOf(other);
    const held = await look();
    expect(held).toMatchObject({
      books: [{ id }],
      editions: [{ id }],
      files: [{ id }],
      arrivals: [],
    });
    expect(held.bytes.toSorted()).toEqual([id, held.editions[0]?.cover?.fingerprint].toSorted());
  });

  it("can be stopped while it waits, and has then begun nothing", async () => {
    const device = createQuietDevice();
    void importBooks(startOn(device, endAfter(1)).context, [SEA]);
    const { context, calls } = startOn(device);
    const stop = new AbortController();
    const waiting = importBooks(context, [SEA], { signal: stop.signal });
    await aWhile();
    stop.abort();
    expect(await waiting).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("is refused with the reason when nobody can say whether the shelf is free", async () => {
    const { context } = startOn(createQuietDevice());
    const refused = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;
    vi.spyOn(context.bodyOf(storagePort), "claim").mockResolvedValue(refused);
    expect(await importBooks(context, [SEA])).toEqual([
      { name: "sea.tale", outcome: "refused", error: refused.error },
    ]);
  });
});

describe("a window that starts while another one imports", () => {
  it("leaves the file alone that is on its way, and takes it up when the other window is gone", async () => {
    const device = createQuietDevice();
    const busy = startOn(device, endAfter(1));
    void importBooks(busy.context, [SEA]);
    await vi.waitFor(() => {
      expect(busy.calls).toHaveLength(2);
    });
    const told: Failure[] = [];
    const second = startOn(device);
    await finishLeftImports(second.context, (failure) => told.push(failure));
    expect(told).toEqual([]);
    expect((await second.look()).arrivals).toMatchObject([{ name: "sea.tale" }]);
    const third = startOn(endAppsOn(device));
    await finishLeftImports(third.context, (failure) => told.push(failure));
    expect(told).toMatchObject([{ values: { names: ["sea.tale"] } }]);
  });
});
