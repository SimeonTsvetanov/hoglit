// What all roots share, over the memory body: a second start with the same cells is the app after a restart.
import { INTERNAL_ID, type Result } from "@app/core/contracts";
import { tierOf } from "@app/core/entitlements";
import type { FilesPort } from "@app/platform/files";
import { type StorageBody, storagePort, storedFilesPort } from "@app/platform/storage";
import { createWebIdentity } from "@app/platform/identity/web";
import { createWebMedia } from "@app/platform/media/web";
import { createWebNet } from "@app/platform/net/web";
import { createNoReminder } from "@app/platform/reminder/web";
import { GOOGLE_APP } from "./server.ts";
import { createWebVoice } from "@app/platform/voice/web";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import type { WindowPort, WindowShape } from "@app/platform/window";
import { describe, expect, it, vi } from "vitest";
import { DORMANT } from "./dormant.ts";
import { MODULES } from "./modules.ts";
import { startRegistry } from "./shell/registry/index.ts";
import { type AppBodies, startApp } from "./start-app.ts";

// The registry works as always; the tests only look at what it starts with.
vi.mock("./shell/registry/index.ts", { spy: true });

// The modules of the app and two made-up features, which it does not have yet: `feature.gameplay` with a personal
// switch, and `feature.sync`, which needs Pro.
vi.mock(import("./modules.ts"), async (importOriginal) => {
  const { defineModule } = await import("@app/core/contracts");
  const original = await importOriginal();
  const madeUp = (["feature.gameplay", "feature.sync"] as const).map((id) =>
    defineModule({
      id,
      wave: 1,
      what: "Made up for a test",
      needs: ["platform.storage"],
      switchedOff: { by: ["personal"], readerNotices: "Nothing" },
      emits: [],
      hears: {},
      slots: {},
      words: {
        en: () => Promise.resolve({ default: {} }),
        bg: () => Promise.resolve({ default: {} }),
      },
      publicWords: { sentence: "public.sentence", questions: [] },
    }),
  );
  return { ...original, MODULES: [...original.MODULES, ...madeUp] };
});

/**
 * What runs while nothing can be bought: every module that is awake and free. Asked of the two lists, so that a line there
 * never breaks a test here.
 */
const AWAKE_AND_FREE = MODULES.filter(({ id }) => !DORMANT.has(id) && tierOf(id) !== "pro");

/** Returns the full key under which the storage keeps the switch of a module. */
const keyOfSwitch = (moduleId: string) => `${INTERNAL_ID}:personalSwitch:${moduleId}`;
const GAMEPLAY_KEY = keyOfSwitch("feature.gameplay");
const DAMAGED = JSON.stringify({ id: "feature.gameplay", version: 1, isOn: "no" });
const NEWER = JSON.stringify({ id: "feature.gameplay", version: 99, isOn: false, until: "monday" });

const SHAPE: WindowShape = { width: 390, height: 844, hinge: undefined, posture: "flat" };
const FLAT_WINDOW: WindowPort = {
  current: () => SHAPE,
  subscribe: () => () => undefined,
};
const NO_FILES: FilesPort = {
  pick: () => Promise.resolve([]),
  receiveWith: () => () => undefined,
  handOver: () => undefined,
  save: () => Promise.resolve({ ok: true, value: true }),
};
/** The bodies that a test about the storage does not look at. */
const OTHER_BODIES = {
  keys: { listen: () => () => undefined },
  files: NO_FILES,
  identity: createWebIdentity(GOOGLE_APP),
  media: createWebMedia(),
  net: createWebNet(),
  reminder: createNoReminder(),
  voice: createWebVoice(),
  storedFiles: createMemoryFiles(),
  window: FLAT_WINDOW,
};
const SAVED = { ok: true, value: undefined };
const BLOCKED: Result<never> = { ok: false, error: { code: "STORAGE_BLOCKED" } };

/** Starts the app on a device that holds these cells. */
const startOn = (cells: Map<string, string>) =>
  startApp({ ...OTHER_BODIES, storage: createMemoryStorage({ cells }) });

/** Returns what the registry was given at the last start. */
const lastStart = () => vi.mocked(startRegistry).mock.lastCall?.[0];

describe("startApp", () => {
  it("starts the registry with the modules of the app, without Pro", async () => {
    const { registry, failures } = await startOn(new Map());
    expect(registry.modules).toBe(MODULES);
    expect(registry.running()).toEqual(AWAKE_AND_FREE);
    expect(startRegistry).toHaveBeenCalledOnce();
    // The very same set: an empty one made elsewhere would look equal as long as no module sleeps.
    expect(lastStart()?.dormant).toBe(DORMANT);
    expect(lastStart()?.hasPro).toBe(false);
    expect(lastStart()?.personalOff).toEqual(new Set());
    expect(failures).toEqual([]);
  });

  it("gives each module the body that the root chose", async () => {
    const storage = createMemoryStorage();
    const { registry } = await startApp({ ...OTHER_BODIES, storage });
    const { bodyOf } = registry.contextOf("feature.gameplay");
    expect(bodyOf(storagePort)).toBe(storage);
    expect(bodyOf(storedFilesPort)).toBe(OTHER_BODIES.storedFiles);
  });

  it("does not compile when a root leaves out a body", () => {
    // @ts-expect-error -- `storage` is missing
    const bodies: AppBodies = {};
    expect(bodies).toEqual({});
  });
});

describe("a personal switch", () => {
  it("stands after a restart where the reader left it", async () => {
    const cells = new Map<string, string>();
    const first = await startOn(cells);
    expect(await first.registry.setPersonal("feature.gameplay", false)).toEqual(SAVED);

    const second = await startOn(cells);
    expect(lastStart()?.personalOff).toEqual(new Set(["feature.gameplay"]));
    expect(second.registry.offBy("feature.gameplay")).toBe("personal");
    expect(second.failures).toEqual([]);
    expect(await second.registry.setPersonal("feature.gameplay", true)).toEqual(SAVED);

    await startOn(cells);
    expect(lastStart()?.personalOff).toEqual(new Set());
  });

  it("of a module that this version does not know does no harm, and is kept for the version that does", async () => {
    const key = keyOfSwitch("feature.fromTomorrow");
    const text = JSON.stringify({ id: "feature.fromTomorrow", version: 1, isOn: false });
    const cells = new Map([[key, text]]);
    const { registry, failures } = await startOn(cells);
    expect(registry.running()).toEqual(AWAKE_AND_FREE);
    expect(failures).toEqual([]);
    expect(cells.get(key)).toBe(text);
  });
});

describe("a personal switch that cannot be read", () => {
  it.each([
    ["damaged", DAMAGED, "RECORD_DAMAGED"],
    ["newer", NEWER, "RECORD_NEWER"],
  ])("counts as on and is reported, and hides no other: %s", async (_, text, code) => {
    const other = JSON.stringify({ id: "feature.nowbar", version: 1, isOn: false });
    const cells = new Map([
      [GAMEPLAY_KEY, text],
      [keyOfSwitch("feature.nowbar"), other],
    ]);
    const { failures } = await startOn(cells);
    expect(lastStart()?.personalOff).toEqual(new Set(["feature.nowbar"]));
    expect(failures).toEqual([expect.objectContaining({ code })]);
  });

  it("is reported also when it is not the only one", async () => {
    const cells = new Map([
      [GAMEPLAY_KEY, DAMAGED],
      [keyOfSwitch("feature.nowbar"), "{"],
    ]);
    const { failures } = await startOn(cells);
    expect(failures).toHaveLength(2);
  });

  it("is replaced by the reader's next move when it is damaged", async () => {
    const cells = new Map([[GAMEPLAY_KEY, DAMAGED]]);
    const { registry } = await startOn(cells);
    expect(await registry.setPersonal("feature.gameplay", false)).toEqual(SAVED);

    const { failures } = await startOn(cells);
    expect(lastStart()?.personalOff).toEqual(new Set(["feature.gameplay"]));
    expect(failures).toEqual([]);
  });

  it("stays as it is when it is newer, and the reader's move is not saved", async () => {
    const cells = new Map([[GAMEPLAY_KEY, NEWER]]);
    const { registry } = await startOn(cells);
    const answer = await registry.setPersonal("feature.gameplay", false);
    expect(answer).toMatchObject({ ok: false, error: { code: "RECORD_NEWER" } });
    expect(cells.get(GAMEPLAY_KEY)).toBe(NEWER);
  });

  it("tells whoever moved it when the damaged record cannot be removed", async () => {
    const cells = new Map([[GAMEPLAY_KEY, DAMAGED]]);
    const storage = { ...createMemoryStorage({ cells }), remove: () => Promise.resolve(BLOCKED) };
    const { registry } = await startApp({ ...OTHER_BODIES, storage });
    expect(await registry.setPersonal("feature.gameplay", false)).toBe(BLOCKED);
  });
});

describe("a storage that is full", () => {
  const OFF = JSON.stringify({ id: "feature.gameplay", version: 1, isOn: false });

  it.each([
    ["keeps the switch that is stored", OFF, OFF],
    ["says so also after a damaged switch was removed", DAMAGED, undefined],
  ])("%s", async (_, text, left) => {
    const cells = new Map([[GAMEPLAY_KEY, text]]);
    cells.set = () => {
      throw new DOMException("No space is left", "QuotaExceededError");
    };
    const { registry } = await startOn(cells);
    const answer = await registry.setPersonal("feature.gameplay", true);
    expect(answer).toMatchObject({ ok: false, error: { code: "STORAGE_FULL" } });
    expect(cells.get(GAMEPLAY_KEY)).toBe(left);
  });
});

describe("a storage that cannot be read", () => {
  it("still starts the app, with every switch on, and is reported", async () => {
    const storage: StorageBody = {
      ...createMemoryStorage(),
      list: () => Promise.resolve(BLOCKED),
    };
    const { registry, failures } = await startApp({ ...OTHER_BODIES, storage });
    expect(registry.running()).toEqual(AWAKE_AND_FREE);
    expect(lastStart()?.personalOff).toEqual(new Set());
    expect(failures).toEqual([BLOCKED.error]);
  });
});
