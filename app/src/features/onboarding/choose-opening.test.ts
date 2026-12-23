// When the first run comes, without a browser: a memory storage holds what an earlier start has left.
import { INTERNAL_ID, type ModuleContext } from "@app/core/contracts";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import { startRegistry } from "../../shell/registry/index.ts";
import { chooseOpening } from "./choose-opening.ts";
import { featureOnboarding } from "./module.ts";

const KEY = `${INTERNAL_ID}:firstRun:app`;

/**
 * The context of this module as the registry gives it. Its other needs are left out: the registry refuses a need that
 * is not in the list, and nothing is drawn here.
 */
const contextOver = (storage: StoragePort): ModuleContext =>
  startRegistry({
    modules: [platformStorage, { ...featureOnboarding, needs: ["platform.storage"] }],
    bodies: [storagePort.bind(storage)],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf("feature.onboarding");

/** Asks on a device that holds this text about the first run. */
const askWith = (text: string) =>
  chooseOpening(contextOver(createMemoryStorage({ cells: new Map([[KEY, text]]) })));

const recordOf = (fields: object): string => JSON.stringify({ id: "app", version: 3, ...fields });

describe("the first run", () => {
  it("comes at the very first start", async () => {
    expect(await chooseOpening(contextOver(createMemoryStorage()))).toBe("main.first-run");
  });

  it("does not come again once it is done", async () => {
    expect(await askWith(recordOf({ isDone: true }))).toBeUndefined();
  });

  it("comes for a record that says it is not done", async () => {
    expect(await askWith(recordOf({ isDone: false }))).toBe("main.first-run");
  });

  it.each([
    ["is no record at all", "{"],
    ["is damaged", recordOf({ isDone: "yes" })],
    ["comes from a newer app", recordOf({ version: 99, step: "book" })],
  ])("does not come when what is kept %s", async (_, text) => {
    expect(await askWith(text)).toBeUndefined();
  });

  it("does not come at every start of a device whose storage cannot be read", async () => {
    const refuse = () =>
      Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const);
    expect(
      await chooseOpening(contextOver({ ...createMemoryStorage(), read: refuse })),
    ).toBeUndefined();
  });
});
