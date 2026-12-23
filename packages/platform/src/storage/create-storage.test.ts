// What the shared part of every body does when a device refuses, and with a kind name that would mix up the keys. The kit
// cannot ask for the first, because not every device can be made to refuse a read; the second never reaches a device.
import { defineFact, defineRecord } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { createStorage } from "./create-storage.ts";
import type { StorageDevice } from "./device.ts";
import type { StorageStep } from "./step.ts";

const place = defineRecord({ name: "place", version: 1, fields: { chapter: z.number() } });
const finish = defineFact({ name: "finish", version: 1, fields: { bookId: z.string() } });
const steps: readonly StorageStep[] = [
  { number: 1, creates: { place: "latest", finish: "all" }, changes: {} },
];

/** A device that answers every call with this error. */
function refusingDevice(error: unknown): StorageDevice {
  // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- a device can reject with anything
  const refuse = (): Promise<never> => Promise.reject(error);
  return { get: refuse, getAll: refuse, replace: refuse, remove: refuse, claim: refuse };
}

describe("a storage on a device that refuses", () => {
  it.each([
    ["STORAGE_FULL", new DOMException("no space", "QuotaExceededError")],
    ["STORAGE_BLOCKED", new DOMException("not allowed", "SecurityError")],
    ["STORAGE_BLOCKED", new Error("the database is gone")],
    ["STORAGE_BLOCKED", undefined],
  ])("answers every call with %s and the error of the device", async (code, cause) => {
    const storage = createStorage(refusingDevice(cause), steps);
    const failure = { ok: false, error: { code, cause } };
    expect(await storage.read(place, "a")).toEqual(failure);
    expect(await storage.list(place)).toEqual(failure);
    expect(await storage.change(place, "a", () => ({ chapter: 1 }))).toEqual(failure);
    expect(await storage.remove(place, "a")).toEqual(failure);
    expect(await storage.add(finish, "f", { bookId: "b" })).toEqual(failure);
    expect(await storage.turnInto(place, "a", { factKind: finish, facts: [] })).toEqual(failure);
    expect(await storage.claim(place, "a")).toEqual(failure);
  });
});

describe("a kind name with a colon", () => {
  it("makes every call reject, and is not called a refusal of the device", async () => {
    const named = defineRecord({ name: "place:old", version: 1, fields: {} });
    const namedFact = defineFact({ name: "finish:old", version: 1, fields: {} });
    const creates = { "place:old": "latest", "finish:old": "all" } as const;
    const device = refusingDevice(new Error("not asked"));
    const storage = createStorage(device, [{ number: 1, creates, changes: {} }]);
    await expect(storage.read(named, "a")).rejects.toThrow("Rename it");
    await expect(storage.list(named)).rejects.toThrow("Rename it");
    await expect(storage.change(named, "a", () => ({}))).rejects.toThrow("Rename it");
    await expect(storage.remove(named, "a")).rejects.toThrow("Rename it");
    await expect(storage.add(namedFact, "f", {})).rejects.toThrow("Rename it");
    const turned = storage.turnInto(named, "a", { factKind: namedFact, facts: [] });
    await expect(turned).rejects.toThrow("Rename it");
    await expect(storage.claim(named, "a")).rejects.toThrow("Rename it");
  });
});
