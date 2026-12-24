// When the shelf says that the app was updated, or offers to install it, without a browser: a memory storage holds what the
// reader has read. What the note looks like: tests/e2e/pages/prepared-app/feature.about.spec.ts.
import { INTERNAL_ID, type ModuleContext } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import { platformStorage, type StoragePort, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it } from "vitest";
import type { InstallWay } from "../../shell/layers/index.ts";
import { startRegistry } from "../../shell/registry/index.ts";
import { featureAbout } from "./module.ts";
import { findNews, SECONDS_BEFORE_OFFER } from "./news.ts";
import { VERSIONS } from "./versions.ts";

const [{ number: NEWEST }] = VERSIONS;
const UPDATE = { about: "update", number: NEWEST };
const PLACE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

/** The storage of somebody who has read so long. */
function readFor(seconds: number): StoragePort {
  const session = {
    id: "s1",
    version: SESSION.version,
    editionId: "e1",
    mode: "read",
    startedAt: 1_798_135_200_000,
    endedAt: 1_798_135_200_000 + seconds * 1000,
    day: "2026-12-24",
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    activeSeconds: seconds,
    idleSeconds: 0,
    from: PLACE,
    to: PLACE,
    words: 0,
    wordSeconds: 0,
    audioSeconds: 0,
    playbackSpeed: null,
    appVersion: "0.1.0",
  };
  const cells = new Map([[`${INTERNAL_ID}:${SESSION.name}:s1`, JSON.stringify(session)]]);
  return createMemoryStorage({ cells: seconds > 0 ? cells : new Map<string, string>() });
}

/** The context of this module. Its other needs are left out, because nothing is drawn here. */
const contextOver = (storage: StoragePort): ModuleContext =>
  startRegistry({
    modules: [platformStorage, { ...featureAbout, needs: ["platform.storage"], hears: {} }],
    bodies: [storagePort.bind(storage)],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf("feature.about");

/** Looks for news one after the other, as often as there are ways to install the app. */
async function lookWith(
  storage: StoragePort,
  ways: readonly InstallWay[],
  isTouched = true,
): Promise<readonly unknown[]> {
  const context = contextOver(storage);
  const found: unknown[] = [];
  for (const way of ways) found.push(await findNews({ context, way, isTouched }));
  return found;
}

describe("the note of an update", () => {
  it("comes once to somebody who has read before", async () => {
    expect(await lookWith(readFor(60), ["none", "none"])).toEqual([UPDATE, undefined]);
  });

  it("never comes to a new reader, also not after the first book", async () => {
    const storage = readFor(0);
    expect(await lookWith(storage, ["none"])).toEqual([undefined]);
    const later = { ...storage, list: readFor(60).list };
    expect(await lookWith(later, ["none"])).toEqual([undefined]);
  });
});

describe("the offer to install the app", () => {
  it.each(["offered", "byHand"] as const)(
    "comes once, after ten minutes of reading: %s",
    async (way) => {
      const enough = readFor(SECONDS_BEFORE_OFFER);
      expect(await lookWith(enough, [way, way, way])).toEqual([
        UPDATE,
        { about: "install" },
        undefined,
      ]);
      expect(await lookWith(readFor(SECONDS_BEFORE_OFFER - 1), [way, way])).toEqual([
        UPDATE,
        undefined,
      ]);
    },
  );

  it("does not come where the app is installed or cannot be, nor on a computer without an offer", async () => {
    const enough = (): StoragePort => readFor(SECONDS_BEFORE_OFFER);
    expect(await lookWith(enough(), ["installed", "none", "installed"])).toEqual([
      UPDATE,
      undefined,
      undefined,
    ]);
    expect(await lookWith(enough(), ["byHand", "byHand"], false)).toEqual([UPDATE, undefined]);
  });
});

it("says nothing while the storage cannot be read", async () => {
  const refuse = () => Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const);
  expect(await lookWith({ ...readFor(60), list: refuse }, ["none"])).toEqual([undefined]);
});
