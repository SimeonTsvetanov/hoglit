// What becomes of an open book when the storage is slow, refuses something or meets a mistake of ours.
import type { StoragePort } from "@app/platform/storage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Cells,
  EVENING,
  MIDNIGHT,
  MINUTE,
  openTheBook,
  openWindow,
  OUTLINE,
  pass,
  placeAt,
  readSessions,
  SECOND,
  secondsOf,
} from "./test/reader-window.ts";

/** Refuses every write until it is told to stop. */
function refusing(sound: StoragePort): { readonly storage: StoragePort; allow: () => void } {
  let isOver = false;
  const refuse = () => Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } } as const);
  return {
    storage: {
      ...sound,
      change: (...given) => (isOver ? sound.change(...given) : refuse()),
      turnInto: (...given) => (isOver ? sound.turnInto(...given) : refuse()),
      add: (...given) => (isOver ? sound.add(...given) : refuse()),
    },
    allow: () => {
      isOver = true;
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("a storage that is slow", () => {
  it("is asked for one thing at a time", async () => {
    let underWay = 0;
    let most = 0;
    const slowly = async <Value>(work: () => Promise<Value>): Promise<Value> => {
      underWay += 1;
      most = Math.max(most, underWay);
      await new Promise((resolve) => setTimeout(resolve, 40 * SECOND));
      underWay -= 1;
      return work();
    };
    const { context } = openWindow(new Map(), (sound) => ({
      ...sound,
      change: (...given) => slowly(() => sound.change(...given)),
      turnInto: (...given) => slowly(() => sound.turnInto(...given)),
    }));
    openTheBook(context);
    await pass(5 * MINUTE);
    expect(most).toBe(1);
  });

  it("stores the session as it was when the book was closed, also when midnight has passed since", async () => {
    vi.setSystemTime(MIDNIGHT - 2 * MINUTE);
    const cells: Cells = new Map();
    const answer = Promise.withResolvers<undefined>();
    const { context, heard } = openWindow(cells, (sound) => ({
      ...sound,
      change: async (...given) => {
        await answer.promise;
        return sound.change(...given);
      },
    }));
    const book = openTheBook(context);
    await pass(MINUTE);
    void book.close();
    await pass(5 * MINUTE);
    answer.resolve(undefined);
    await pass(0);
    expect((await readSessions(cells)).closed).toMatchObject([
      { activeSeconds: 60, idleSeconds: 0, endedAt: MIDNIGHT - MINUTE },
    ]);
    expect(heard).toHaveLength(1);
  });

  it("loses no part that midnight has ended meanwhile", async () => {
    vi.setSystemTime(MIDNIGHT - MINUTE);
    const cells: Cells = new Map();
    const answer = Promise.withResolvers<undefined>();
    const { context } = openWindow(cells, (sound) => ({
      ...sound,
      turnInto: async (...given) => {
        await answer.promise;
        return sound.turnInto(...given);
      },
    }));
    const book = openTheBook(context);
    await pass(70 * SECOND);
    book.tell({ kind: "touch" });
    answer.resolve(undefined);
    await book.close();
    expect((await readSessions(cells)).closed).toMatchObject([
      { day: "2026-12-23", activeSeconds: 60 },
      { day: "2026-12-24", activeSeconds: 10 },
    ]);
  });
});

describe("a storage that refuses", () => {
  it("is told once, and everything that was read is kept when it takes something again", async () => {
    vi.setSystemTime(MIDNIGHT - 2 * MINUTE);
    const cells: Cells = new Map();
    let allow = (): void => undefined;
    const { context, told, heard } = openWindow(cells, (sound) => {
      const spoiled = refusing(sound);
      ({ allow } = spoiled);
      return spoiled.storage;
    });
    const book = openTheBook(context);
    // Over midnight, so that a part has ended which nobody could store.
    await pass(4 * MINUTE);
    expect(told).toEqual([{ code: "STORAGE_FULL" }]);
    expect(cells.size).toBe(0);
    expect(heard).toEqual([]);
    allow();
    await book.close();
    await pass(0);
    expect(secondsOf((await readSessions(cells)).closed)).toEqual([120, 120]);
    expect(heard).toHaveLength(2);
    expect(told).toHaveLength(1);
  });

  it("leaves the last saved state for the next start when it refuses the end", async () => {
    const cells: Cells = new Map();
    const { context, told, heard } = openWindow(cells, (sound) => ({
      ...sound,
      turnInto: (kind, id, into) =>
        into.facts.length === 0
          ? sound.turnInto(kind, id, into)
          : Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } }),
    }));
    const book = openTheBook(context);
    await pass(40 * SECOND);
    await book.close();
    expect(told).toEqual([{ code: "STORAGE_BLOCKED" }]);
    expect(heard).toEqual([]);
    // The same cells and no copy: a closed book holds nothing, so another window can close it.
    const other = openWindow(cells);
    await other.started;
    await pass(0);
    expect(secondsOf((await readSessions(cells)).closed)).toEqual([30]);
    expect(other.heard).toHaveLength(1);
  });

  it("never makes the reader wait: a store that never ends holds up nothing that is told", async () => {
    const { context } = openWindow(new Map(), (sound) => ({
      ...sound,
      change: () => new Promise(() => undefined),
    }));
    const book = openTheBook(context);
    await pass(MINUTE);
    expect(() => {
      book.tell({ kind: "turn", to: placeAt(1_000), outline: OUTLINE });
    }).not.toThrow();
  });

  it("does not stop the saves after it when a store fails by a mistake of ours", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const cells: Cells = new Map();
    let calls = 0;
    const { context } = openWindow(cells, (sound) => ({
      ...sound,
      change: (...given) =>
        (calls += 1) === 1 ? Promise.reject(new Error("a bug")) : sound.change(...given),
    }));
    openTheBook(context);
    await pass(30 * SECOND);
    expect(report).toHaveBeenCalledOnce();
    expect(secondsOf((await readSessions(cells)).open)).toEqual([30]);
  });

  it("can be asked for the end again, which is still the moment when the book was closed", async () => {
    const cells: Cells = new Map();
    let allow = (): void => undefined;
    const { context, heard } = openWindow(cells, (sound) => {
      const spoiled = refusing(sound);
      ({ allow } = spoiled);
      return spoiled.storage;
    });
    const book = openTheBook(context);
    await pass(40 * SECOND);
    await book.close();
    // Over midnight, which would end one more part if the time still went on.
    await pass(6 * 60 * MINUTE);
    allow();
    await book.close();
    await pass(0);
    expect((await readSessions(cells)).closed).toMatchObject([
      { activeSeconds: 40, idleSeconds: 0, endedAt: EVENING + 40 * SECOND },
    ]);
    expect(heard).toHaveLength(1);
  });

  it("gets no record that this window could not claim", async () => {
    const cells: Cells = new Map();
    const { context, told } = openWindow(cells, (sound) => ({
      ...sound,
      claim: () => Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } }),
    }));
    openTheBook(context);
    await pass(0);
    expect(cells.size).toBe(0);
    expect(told).toEqual([{ code: "STORAGE_BLOCKED" }]);
  });

  it("gets no record under an id that another window has: ids that are not random are a mistake of ours", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const cells: Cells = new Map();
    const { context, told } = openWindow(cells, (sound) => ({
      ...sound,
      claim: () => Promise.resolve({ ok: true, value: undefined }),
    }));
    openTheBook(context);
    await pass(0);
    expect(cells.size).toBe(0);
    expect(told).toEqual([]);
    const cause: unknown = expect.objectContaining({
      message: expect.stringContaining("Make ids that are random") as unknown,
    });
    expect(report).toHaveBeenCalledExactlyOnceWith(expect.any(String), cause);
  });
});
