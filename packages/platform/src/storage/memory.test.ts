import { defineRecord } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { FIRST_STEP, PLACE_COUNT } from "./test/fixtures.ts";
import { createMemoryBench } from "./test/memory-bench.ts";
import { STORAGE_KIT } from "./test/kit.ts";
import { createMemoryStorage } from "./memory.ts";
import { STORAGE_STEPS } from "./steps/list.ts";

const KEY = "pagenest:kitPlaceCount:a";

describe("the memory body", () => {
  it.each(STORAGE_KIT)("$promise", ({ run }) => run(createMemoryBench()));

  it("opens with the steps of the app when none are handed over", async () => {
    // Its version is looked up, so that this test stays true after the next step; with other steps the call rejects.
    const last = STORAGE_STEPS.findLast(
      ({ creates, changes }) => "personalSwitch" in creates || "personalSwitch" in changes,
    );
    const version = last?.number ?? 0;
    const personalSwitch = defineRecord({ name: "personalSwitch", version, fields: {} });
    const list = await createMemoryStorage().list(personalSwitch);
    expect(list).toEqual({ ok: true, value: { records: [], unread: [] } });
  });

  it("keeps JSON under a key with the internal id", async () => {
    const cells = new Map<string, string>();
    const storage = createMemoryStorage({ cells, steps: FIRST_STEP });
    const written = await storage.change(PLACE_COUNT, "a", () => ({ count: 1 }));
    expect(written).toEqual({ ok: true, value: undefined });
    expect([...cells.keys()]).toEqual([KEY]);
    expect(JSON.parse(cells.get(KEY) ?? "")).toEqual({ id: "a", version: 1, count: 1 });
  });

  it("gives every storage its own cells when none are handed over", async () => {
    const steps = FIRST_STEP;
    await createMemoryStorage({ steps }).change(PLACE_COUNT, "a", () => ({ count: 1 }));
    const other = await createMemoryStorage({ steps }).read(PLACE_COUNT, "a");
    expect(other).toEqual({ ok: true, value: undefined });
  });

  it.each([
    ["no JSON", "{"],
    ["JSON that is not a record", "7"],
  ])("calls a cell with %s one damaged record, and leaves it alone", async (_what, text) => {
    const cells = new Map([[KEY, text]]);
    const storage = createMemoryStorage({ cells, steps: FIRST_STEP });
    const damaged = { ok: false, error: { code: "RECORD_DAMAGED" } };
    expect(await storage.list(PLACE_COUNT)).toMatchObject({
      ok: true,
      value: { records: [], unread: [{ id: "a", error: { code: "RECORD_DAMAGED" } }] },
    });
    expect(await storage.read(PLACE_COUNT, "a")).toMatchObject(damaged);
    expect(await storage.change(PLACE_COUNT, "a", () => ({ count: 1 }))).toMatchObject(damaged);
    expect(cells.get(KEY)).toBe(text);
  });
});
