// What the next start does with a session that a killed app has left open, and with one that another window reads in.
import type { StoragePort } from "@app/platform/storage";
import { INTERNAL_ID } from "@app/core/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Cells,
  EVENING,
  MIDNIGHT,
  MINUTE,
  openTheBook,
  openWindow,
  pass,
  placeAt,
  readSessions,
  SECOND,
} from "./test/reader-window.ts";

/** Opens a book in a window over the cells. */
const openIn = (cells: Cells) => openTheBook(openWindow(cells).context);

/** Returns a device on which a killed app has left a session of 30 seconds. */
async function leaveOpen(): Promise<Cells> {
  const cells: Cells = new Map();
  openIn(cells);
  await pass(45 * SECOND);
  return new Map(cells);
}

/** Starts the app on a device, and waits until everything has been heard. */
async function startOn(
  cells: Cells,
  spoil?: (sound: StoragePort) => StoragePort,
): Promise<ReturnType<typeof openWindow>> {
  const window = openWindow(cells, spoil);
  await window.started;
  await pass(0);
  return window;
}

const REFUSED = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;
const refuse = () => Promise.resolve(REFUSED);

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("an app that was killed", () => {
  it("at any second has lost at most 30 of them, and the next start sends the end once", async () => {
    const cells: Cells = new Map();
    openIn(cells);
    for (let second = 1; second <= 100; second += 1) {
      await pass(SECOND);
      // What the device holds when the app is killed now.
      const left: Cells = new Map(cells);
      const { heard } = await startOn(left);
      const { closed, open } = await readSessions(left);
      expect(open).toEqual([]);
      expect(closed).toHaveLength(1);
      const active = closed[0]?.activeSeconds ?? 0;
      expect(active).toBeGreaterThanOrEqual(second - 30);
      expect(active).toBeLessThanOrEqual(second);
      const expected = { sessionId: closed[0]?.id, editionId: "e1", activeSeconds: active };
      expect(heard).toEqual([expected]);
      expect((await startOn(left)).heard).toEqual([]);
    }
  });

  it("gives a session that is, but for its kind, what was saved last", async () => {
    const cells = await leaveOpen();
    const [saved] = (await readSessions(cells)).open;
    await pass(3_600 * SECOND);
    await startOn(cells);
    expect((await readSessions(cells)).closed).toEqual([saved]);
  });

  it("keeps what a newer app has written into the session", async () => {
    const cells = await leaveOpen();
    for (const [key, text] of cells) {
      cells.set(key, JSON.stringify({ ...(JSON.parse(text) as object), light: "candle" }));
    }
    await startOn(cells);
    expect((await readSessions(cells)).closed).toMatchObject([{ light: "candle" }]);
  });
});

describe("another window", () => {
  it("keeps the session that it still reads in", async () => {
    const cells: Cells = new Map();
    const book = openIn(cells);
    await pass(40 * SECOND);
    const second = await startOn(cells);
    expect((await readSessions(cells)).closed).toEqual([]);
    expect(second.heard).toEqual([]);
    await book.close();
    expect((await readSessions(cells)).closed).toMatchObject([{ activeSeconds: 40 }]);
  });

  it("keeps also the part that began at midnight", async () => {
    vi.setSystemTime(MIDNIGHT - 2 * MINUTE);
    const cells: Cells = new Map();
    openIn(cells);
    await pass(3 * MINUTE);
    const second = await startOn(cells);
    expect((await readSessions(cells)).open).toMatchObject([{ day: "2026-12-24" }]);
    expect(second.heard).toEqual([]);
  });

  it("lets go of a closed book also when a mistake of ours kept its end from being stored", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const cells: Cells = new Map();
    const book = openIn(cells);
    await pass(40 * SECOND);
    book.tell({ kind: "jump", to: { ...placeAt(1_000), progress: Number.NaN } });
    await book.close();
    expect(report).toHaveBeenCalledOnce();
    await startOn(cells);
    expect(await readSessions(cells)).toMatchObject({ open: [], closed: [{ activeSeconds: 30 }] });
  });

  it("never finds a record that is written and not claimed yet", async () => {
    const found: unknown[] = [];
    const { context } = openWindow(new Map(), (sound) => ({
      ...sound,
      change: async (kind, id, next) => {
        found.push(await sound.claim(kind, id));
        return sound.change(kind, id, next);
      },
    }));
    openTheBook(context);
    await pass(0);
    expect(found).toEqual([{ ok: true, value: undefined }]);
  });

  it("deletes the history while the start closes a session: it does not come back, and nothing is sent", async () => {
    const cells = await leaveOpen();
    const { heard } = await startOn(cells, (sound) => ({
      ...sound,
      turnInto: async (kind, id, into) => {
        await sound.remove(kind, id);
        return sound.turnInto(kind, id, into);
      },
    }));
    expect(cells.size).toBe(0);
    expect(heard).toEqual([]);
  });

  it("closes its session after the start has listed it: nothing is added or sent a second time", async () => {
    const cells: Cells = new Map();
    const book = openIn(cells);
    await pass(40 * SECOND);
    const second = await startOn(cells, (sound) => ({
      ...sound,
      claim: async (kind, id) => {
        await book.close();
        return sound.claim(kind, id);
      },
    }));
    const { closed, open } = await readSessions(cells);
    expect(closed).toMatchObject([{ activeSeconds: 40 }]);
    expect(open).toEqual([]);
    expect(second.heard).toEqual([]);
  });
});

describe("a start that cannot close it", () => {
  it.each([
    ["list what was left", { list: refuse }],
    ["claim it", { claim: refuse }],
    ["read it", { read: refuse }],
    ["store it", { turnInto: refuse }],
  ])(
    "because the storage refuses to %s: the reader is told, and the next start does it",
    async (_what, refusal) => {
      const cells = await leaveOpen();
      const { told, heard } = await startOn(cells, (sound) => ({ ...sound, ...refusal }));
      expect(told).toEqual([REFUSED.error]);
      expect(heard).toEqual([]);
      expect((await startOn(cells)).heard).toHaveLength(1);
    },
  );

  it("because of a mistake of ours: that is written down, and the start goes on", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const cells = await leaveOpen();
    const bug = new Error("a bug");
    await startOn(cells, (sound) => ({ ...sound, list: () => Promise.reject(bug) }));
    expect(report).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("next start"), bug);
  });
});

describe("a session that cannot be read", () => {
  const key = `${INTERNAL_ID}:openSession:other`;

  it("is told once and removed when it is damaged, and holds up no other", async () => {
    const cells = await leaveOpen();
    cells.set(key, "{");
    const { told, heard } = await startOn(cells);
    expect(told).toMatchObject([{ code: "SESSION_DAMAGED" }]);
    expect(heard).toHaveLength(1);
    expect((await startOn(cells)).told).toEqual([]);
  });

  it("stays when a newer app has written it", async () => {
    const newer = JSON.stringify({ id: "other", version: 99 });
    const cells: Cells = new Map([[key, newer]]);
    const { told } = await startOn(cells);
    expect(told).toMatchObject([{ code: "RECORD_NEWER" }]);
    expect(cells.get(key)).toBe(newer);
  });
});
