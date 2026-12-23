import { INTERNAL_ID } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "./memory.ts";
import type { StoragePort } from "./port.ts";
import { saveChoice } from "./save-choice.ts";
import { FIRST_STEP, PLACE_COUNT } from "./test/fixtures.ts";

const KEY = `${INTERNAL_ID}:kitPlaceCount:a`;
const SAVED = { ok: true, value: undefined };

const saveCount = (storage: StoragePort, count: () => number) =>
  saveChoice(storage, { kind: PLACE_COUNT, id: "a", fields: () => ({ count: count() }) });

/** Returns a storage that holds the text under {@link KEY}, and its cells. */
function openWith(text: string) {
  const cells = new Map([[KEY, text]]);
  return { cells, storage: createMemoryStorage({ cells, steps: FIRST_STEP }) };
}

describe("saveChoice", () => {
  it.each([
    ["a sound record", JSON.stringify({ id: "a", version: 1, count: 1 })],
    ["a damaged one", JSON.stringify({ id: "a", version: 1, count: "many" })],
    ["one that is no record at all", "{"],
  ])("writes over %s", async (_, text) => {
    const { storage } = openWith(text);
    expect(await saveCount(storage, () => 2)).toEqual(SAVED);
    expect(valueOf(await storage.read(PLACE_COUNT, "a"))).toMatchObject({ count: 2 });
  });

  it("leaves a newer record as it is and says that nothing was saved", async () => {
    const newer = JSON.stringify({ id: "a", version: 99, count: 1, until: "monday" });
    const { cells, storage } = openWith(newer);
    const answer = await saveCount(storage, () => 2);
    expect(answer).toMatchObject({ ok: false, error: { code: "RECORD_NEWER" } });
    expect(cells.get(KEY)).toBe(newer);
  });

  it("gives back the failure when the damaged record cannot be removed", async () => {
    const blocked = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;
    const storage = { ...openWith("{").storage, remove: () => Promise.resolve(blocked) };
    expect(await saveCount(storage, () => 2)).toBe(blocked);
  });

  it("asks for the fields when it writes, so that the last of two quick choices stays", async () => {
    const { storage } = openWith("{");
    let count = 1;
    const first = saveCount(storage, () => count);
    count = 2;
    const second = saveCount(storage, () => count);
    expect(await Promise.all([first, second])).toEqual([SAVED, SAVED]);
    expect(valueOf(await storage.read(PLACE_COUNT, "a"))).toMatchObject({ count: 2 });
  });
});
