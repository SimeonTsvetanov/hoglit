// What the first drawing is given, without a browser: the drawing itself is replaced, and all that leads to it is real.
import { type Failure, INTERNAL_ID, type Locator } from "@app/core/contracts";
import { SESSION } from "@app/core/sessions";
import type { StoragePort } from "@app/platform/storage";
import { createWebIdentity } from "@app/platform/identity/web";
import { createWebMedia } from "@app/platform/media/web";
import { createWebNet } from "@app/platform/net/web";
import { createNoReminder } from "@app/platform/reminder/web";
import { GOOGLE_APP } from "./server.ts";
import { createWebVoice } from "@app/platform/voice/web";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import type { WindowPort, WindowShape } from "@app/platform/window";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showApp } from "./show-app.tsx";
import { ARRIVAL, type Arrival } from "./shell/import/index.ts";
import { Layers } from "./shell/layers/index.ts";
import { openBook } from "./shell/recorder/index.ts";
import { startApp } from "./start-app.ts";

// A page draws into an element; here a text is enough for the components to run.
vi.mock("react-dom/client", () => ({ createRoot: () => ({ render: renderToString }) }));
vi.mock(import("./shell/layers/index.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  Layers: vi.fn((): ReactNode => null),
  openFirstScreen: () => Promise.resolve(),
}));

const SHAPE: WindowShape = { width: 390, height: 844, hinge: undefined, posture: "flat" };
const WINDOW: WindowPort = {
  current: () => SHAPE,
  subscribe: () => () => undefined,
};
/** The bodies that a test about the storage does not look at. */
const OTHER_BODIES = {
  keys: { listen: () => () => undefined },
  files: {
    pick: () => Promise.resolve([]),
    receiveWith: () => () => undefined,
    handOver: () => undefined,
    save: () => Promise.resolve({ ok: true, value: true } as const),
  },
  identity: createWebIdentity(GOOGLE_APP),
  media: createWebMedia(),
  net: createWebNet(),
  reminder: createNoReminder(),
  voice: createWebVoice(),
  storedFiles: createMemoryFiles(),
  window: WINDOW,
};

beforeEach(() => {
  vi.stubGlobal("navigator", { languages: ["en"] });
  vi.stubGlobal("document", {
    documentElement: {},
    getElementById: () => ({}),
    visibilityState: "hidden", // so that the look does not follow the day here
    addEventListener: () => undefined,
  });
});

/** Opens the app on a device that holds these cells, and returns the failures that the first drawing is given. */
async function openWith(
  cells: ReadonlyMap<string, string>,
  {
    breakStorage = () => undefined,
  }: { readonly breakStorage?: (storage: StoragePort) => void } = {},
): Promise<readonly Failure[] | undefined> {
  const storage = createMemoryStorage({ cells: new Map(cells) });
  breakStorage(storage);
  vi.mocked(Layers).mockClear();
  await showApp(await startApp({ ...OTHER_BODIES, storage }));
  return vi.mocked(Layers).mock.calls[0]?.[0].failures;
}

describe("showApp", () => {
  const language = [`${INTERNAL_ID}:language:app`, "{"] as const;
  const personalSwitch = [`${INTERNAL_ID}:personalSwitch:feature.stats`, "{"] as const;

  it.each([
    ["nothing", [], 0],
    ["the language", [language], 1],
    ["a switch", [personalSwitch], 1],
    ["both", [language, personalSwitch], 2],
  ])("tells the reader when %s could not be read", async (_, cells, count) => {
    const failures = await openWith(new Map(cells));
    expect(failures?.map(({ code }) => code)).toEqual(Array(count).fill("RECORD_DAMAGED"));
  });

  it("tells the reader also what goes wrong after the first drawing, beside what is told already", async () => {
    const cells = new Map([language, [`${INTERNAL_ID}:openSession:s1`, "{"]]);
    expect(await openWith(cells)).toHaveLength(1);
    await vi.waitFor(() => {
      const failures = vi.mocked(Layers).mock.lastCall?.[0].failures;
      expect(failures?.map(({ code }) => code)).toEqual(["RECORD_DAMAGED", "SESSION_DAMAGED"]);
    });
  });

  it("tells which books did not arrive, after the first drawing and beside what is told already", async () => {
    const fields = { name: "alice.epub", bytes: 1, number: 1, isRefused: false } satisfies Arrival;
    const arrival = { id: "a", version: ARRIVAL.version, ...fields };
    const left = [`${INTERNAL_ID}:arrival:a`, JSON.stringify(arrival)] as const;
    // The recorder tells of its own, so two failures come after the first drawing, in any order.
    const session = [`${INTERNAL_ID}:openSession:s1`, "{"] as const;
    expect(await openWith(new Map([language, left, session]))).toHaveLength(1);
    await vi.waitFor(() => {
      const failures = vi.mocked(Layers).mock.lastCall?.[0].failures;
      expect(failures).toHaveLength(3);
      expect(failures).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "RECORD_DAMAGED" }),
          expect.objectContaining({ code: "SESSION_DAMAGED" }),
          { code: "BOOKS_NOT_ARRIVED", values: { names: ["alice.epub"] } },
        ]),
      );
    });
  });

  it.each([
    [
      "is refused",
      () => Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const),
    ],
    ["never ends", () => new Promise<never>(() => undefined)],
  ])("opens the app when the look for a session left open %s", async (_, list) => {
    const storage = createMemoryStorage();
    const app = await startApp({ ...OTHER_BODIES, storage });
    vi.spyOn(storage, "list").mockImplementation(list);
    vi.mocked(Layers).mockClear();
    await showApp(app);
    expect(Layers).toHaveBeenCalled();
  });

  // A session without a version would not be stored, and the reader would hear nothing of it.
  it("gives every session the address of the script as the version of the app", async () => {
    const storage = createMemoryStorage();
    const app = await startApp({ ...OTHER_BODIES, storage });
    await showApp(app);
    const from: Locator = {
      chapter: 0,
      charactersBefore: 0,
      countingRule: 1,
      around: { before: "", after: "" },
      progress: 0,
    };
    const recorder = app.registry.contextOf("shell.recorder");
    await openBook(recorder, { editionId: "e1", from }).close();
    const appVersion: unknown = expect.stringMatching(/show-app\.tsx$/);
    expect(await storage.list(SESSION)).toMatchObject({ value: { records: [{ appVersion }] } });
  });

  it.each([
    [
      "is refused",
      () => Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } } as const),
    ],
    ["throws", () => Promise.reject(new Error("made up"))],
    ["never ends", () => new Promise<never>(() => undefined)],
  ])("opens the app all the same when clearing up after an import %s", async (_, claim) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const breakStorage = (storage: StoragePort) =>
      vi.spyOn(storage, "claim").mockImplementation(claim);
    expect(await openWith(new Map(), { breakStorage })).toEqual([]);
  });
});
