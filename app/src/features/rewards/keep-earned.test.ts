import type { Failure, ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { readFor } from "@app/core/metrics/kit";
import { REWARD } from "@app/core/rewards";
import { SESSION } from "@app/core/sessions";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { expect, it } from "vitest";
import { startRegistry } from "../../shell/registry/index.ts";
import { giveRewards, lookForRewards } from "./keep-earned.ts";
import { markSeen } from "./mark-seen.ts";
import { featureRewards } from "./module.ts";

const ENDED = { sessionId: "s35", editionId: "alice-epub", activeSeconds: 2100 };
const FULL: Failure = { code: "STORAGE_FULL" };

/** This module over a storage in which somebody has read for 35 minutes. `sent` fills with the codes that it tells of. */
async function start(disturb: (storage: StoragePort) => Partial<StoragePort> = () => ({})) {
  const storage = createMemoryStorage();
  const { id, ...session } = readFor(35, { words: 7000, wordSeconds: 2100 });
  valueOf(await storage.add(SESSION, id, session));
  const sent: string[] = [];
  const registry = startRegistry({
    modules: [platformStorage, { ...featureRewards, needs: ["platform.storage"], hears: {} }],
    bodies: [storagePort.bind({ ...storage, ...disturb(storage) })],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  });
  const inner = registry.contextOf("feature.rewards");
  const context: ModuleContext = {
    ...inner,
    send: (_name, payload) => {
      if ("code" in payload) sent.push(payload.code as string);
    },
  };
  const kept = async () =>
    valueOf(await storage.list(REWARD)).records.map(({ id, isSeen }) => [id, isSeen]);
  return { context, sent, kept };
}

it("keeps what a session has earned, and tells of each once", async () => {
  const { context, sent, kept } = await start();
  await lookForRewards(ENDED, context);
  await lookForRewards(ENDED, context);
  expect(new Set(sent).size).toBe(sent.length);
  expect(sent).toEqual(expect.arrayContaining(["day-1", "day-30"]));
  expect(sent).not.toContain("day-60");
  expect(new Set((await kept()).map(([code]) => code))).toEqual(new Set(sent));
});

it("tells of a reward once when two windows look at the same moment", async () => {
  const { context, sent } = await start();
  await Promise.all([giveRewards(context), giveRewards(context)]);
  expect(sent.filter((code) => code === "day-1")).toHaveLength(1);
});

it("remembers which rewards were seen, also after the next look", async () => {
  const { context, kept } = await start();
  await giveRewards(context);
  await markSeen(context, ["day-1"]);
  await giveRewards(context);
  expect(await kept()).toEqual(
    expect.arrayContaining([
      ["day-1", true],
      ["day-30", false],
    ]),
  );
});

it("tells of nothing that could not be kept, and gives it with the next look", async () => {
  let isFull = true;
  const { context, sent } = await start((inner) => ({
    change: (...asked) =>
      isFull ? Promise.resolve({ ok: false, error: FULL }) : inner.change(...asked),
  }));
  await expect(lookForRewards(ENDED, context)).rejects.toMatchObject({ cause: FULL });
  expect(sent).toEqual([]);
  isFull = false;
  await lookForRewards(ENDED, context);
  expect(sent).toContain("day-1");
});
