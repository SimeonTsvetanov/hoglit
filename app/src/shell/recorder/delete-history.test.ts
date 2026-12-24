// "Delete my reading history" between a reader, other windows and a device that refuses. What it leaves of each kind is asked
// in app/test/deleted-history.test.ts; that it is one step is a promise of the storage kit (test/erasures.ts there).
import { EARLIER_GROWTH, type Growth, growthOf, levelOf, NO_GROWTH } from "@app/core/companion";
import { INTERNAL_ID, type Result, type Session, type Stored } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { OPEN_SESSION, SESSION } from "@app/core/sessions";
import { eraserPort, type StoragePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { claimShelf } from "../import/index.ts";
import { deleteHistory } from "./index.ts";
import {
  type Cells,
  EVENING,
  MINUTE,
  openTheBook,
  openWindow,
  pass,
  readSessions,
  SECOND,
} from "./test/reader-window.ts";

const DONE = { ok: true, value: undefined };
const BLOCKED: Result<never> = { ok: false, error: { code: "STORAGE_BLOCKED" } };

/** Returns the growth as a later wave will show it: from the sessions that are there, on top of the sum. */
async function growthOn(cells: Cells): Promise<Growth> {
  const { closed, open } = await readSessions(cells);
  const earlier = valueOf(await createMemoryStorage({ cells }).read(EARLIER_GROWTH, "app"));
  return growthOf([...closed, ...open], earlier ?? NO_GROWTH);
}

/** Lays closed sessions on a device, each with its day and its minutes. Returns the session that they were made after. */
async function layDown(
  cells: Cells,
  sessions: readonly (readonly [day: string, minutes: number])[],
): Promise<Stored<Session>> {
  const elsewhere: Cells = new Map();
  openTheBook(openWindow(elsewhere).context);
  await pass(SECOND);
  const [pattern] = (await readSessions(elsewhere)).open;
  if (pattern === undefined) throw new Error("The recorder stores a session at its start.");
  for (const [day, minutes] of sessions) {
    const session: Stored<Session> = { ...pattern, id: day, day, activeSeconds: minutes * 60 };
    cells.set(`${INTERNAL_ID}:${SESSION.name}:${day}`, JSON.stringify(session));
  }
  return pattern;
}

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("the hedgehog, when the history is deleted (AC-58)", () => {
  it("keeps its units, its level and its days, also after a second history", async () => {
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const histories = [
      {
        days: [
          ["2026-12-20", 200],
          ["2026-12-21", 65],
          ["2026-12-22", 0],
        ],
        sum: [1_255, 2],
      },
      { days: [["2026-12-23", 90]], sum: [1_855, 3] },
      { days: [], sum: [1_855, 3] },
    ] as const;
    for (const { days, sum } of histories) {
      await layDown(cells, days);
      const before = await growthOn(cells);
      expect(before).toEqual({ tenths: sum[0], days: sum[1] });
      expect(await deleteHistory(context)).toEqual(DONE);
      expect(await readSessions(cells)).toEqual({ closed: [], open: [] });
      expect(await growthOn(cells)).toEqual(before);
      expect(levelOf(await growthOn(cells))).toBe(levelOf(before));
    }
  });

  it("gets what the running session has earned, and that once when it also lies there closed", async () => {
    const cells: Cells = new Map();
    const pattern = await layDown(cells, [["2026-12-20", 10]]);
    const open = { ...pattern, id: "2026-12-20", day: "2026-12-20", activeSeconds: 540 };
    const other = { ...pattern, id: "o1", activeSeconds: 300 };
    for (const session of [open, other]) {
      cells.set(`${INTERNAL_ID}:${OPEN_SESSION.name}:${session.id}`, JSON.stringify(session));
    }
    expect(await deleteHistory(openWindow(cells).context)).toEqual(DONE);
    expect(await growthOn(cells)).toEqual({ tenths: 150, days: 2 });
  });

  it("has no record of a deletion when nothing was earned", async () => {
    const cells: Cells = new Map();
    await layDown(cells, [["2026-12-20", 0]]);
    expect(await deleteHistory(openWindow(cells).context)).toEqual(DONE);
    expect([...cells]).toEqual([]);
  });
});

describe("a book that is open while the history is deleted", () => {
  /** Reads for a while in a window, and deletes in the same one or in another. */
  async function readAndDelete(cells: Cells, deletesIn: "the same window" | "another window") {
    const reading = openWindow(cells);
    const book = openTheBook(reading.context);
    await pass(35 * SECOND);
    const [old] = (await readSessions(cells)).open;
    await pass(10 * SECOND);
    const { context } = deletesIn === "another window" ? openWindow(cells) : reading;
    expect(await deleteHistory(context)).toEqual(DONE);
    return { reading, book, oldId: old?.id };
  }

  it.each(["the same window", "another window"] as const)(
    "goes on with a new session, when that is done in %s",
    async (where) => {
      const cells: Cells = new Map();
      const { reading, book, oldId } = await readAndDelete(cells, where);
      book.tell({ kind: "touch" });
      await pass(MINUTE);
      const [now, ...others] = (await readSessions(cells)).open;
      expect(others).toEqual([]);
      expect(now?.id).not.toBe(oldId);
      // Not a second from before the deletion.
      expect(now?.startedAt).toBeGreaterThanOrEqual(EVENING + 45 * SECOND);
      await book.close();
      await pass(0);
      expect((await readSessions(cells)).closed.map(({ id }) => id)).toEqual([now?.id]);
      expect(reading.heard.map(({ sessionId }) => sessionId)).toEqual([now?.id]);
      expect(reading.told).toEqual([]);
    },
  );

  it.each(["the same window", "another window"] as const)(
    "leaves nothing, when it is closed before the next save after %s has deleted",
    async (where) => {
      const cells: Cells = new Map();
      const { reading, book } = await readAndDelete(cells, where);
      await book.close();
      await pass(0);
      expect(await readSessions(cells)).toEqual({ closed: [], open: [] });
      expect(reading.heard).toEqual([]);
    },
  );
});

describe("a session that is not stored yet when the history is deleted", () => {
  /** Opens a book on a device that keeps no new record until `allow` is called. */
  function readOnFullDevice(cells: Cells) {
    let isFull = true;
    const reading = openWindow(cells, (sound) => ({
      ...sound,
      change: (...given) =>
        isFull
          ? Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } })
          : sound.change(...given),
      // Nothing old may be written even for a moment: it could then not be taken back.
      remove: () => Promise.resolve(BLOCKED),
    }));
    const allow = (): void => {
      isFull = false;
    };
    return { ...reading, book: openTheBook(reading.context), allow };
  }

  it("does not come back when the device has space again: who reads on has a new one", async () => {
    const cells: Cells = new Map();
    const { context, book, allow, heard } = readOnFullDevice(cells);
    await pass(20 * MINUTE);
    allow();
    expect(await deleteHistory(context)).toEqual(DONE);
    book.tell({ kind: "touch" });
    await pass(MINUTE);
    await book.close();
    await pass(0);
    const { closed, open } = await readSessions(cells);
    expect(open).toEqual([]);
    // The next save, half a minute later, finds out.
    const startedAt = EVENING + 20 * MINUTE + 30 * SECOND;
    expect(closed).toMatchObject([{ startedAt, activeSeconds: 30 }]);
    expect(heard).toHaveLength(1);
  });

  it("leaves nothing when its book is closed before the next save", async () => {
    const cells: Cells = new Map();
    const { context, book, allow, heard } = readOnFullDevice(cells);
    await pass(20 * MINUTE);
    allow();
    expect(await deleteHistory(context)).toEqual(DONE);
    await book.close();
    await pass(0);
    expect([...cells]).toEqual([]);
    expect(heard).toEqual([]);
  });

  it("keeps its time when the deletion was refused", async () => {
    const cells: Cells = new Map();
    const { context, book, allow } = readOnFullDevice(cells);
    await pass(MINUTE);
    vi.spyOn(context.bodyOf(eraserPort), "erase").mockResolvedValue(BLOCKED);
    expect(await deleteHistory(context)).toEqual(BLOCKED);
    allow();
    await book.close();
    expect((await readSessions(cells)).closed).toMatchObject([{ activeSeconds: 60 }]);
  });

  /**
   * Opens a book on a device whose first writes get these answers, or wait until `go` is called and are then done.
   *
   * @param removals - The answers of the first removals. The later ones are done.
   */
  function readOnSlowDevice(
    cells: Cells,
    answers: readonly Result<never>[],
    removals: readonly Result<never>[] = [],
  ) {
    const { promise, resolve } = Promise.withResolvers<undefined>();
    const left = [...answers];
    const refusals = [...removals];
    const reading = openWindow(cells, (sound) => ({
      ...sound,
      remove: async (...given) => refusals.shift() ?? (await sound.remove(...given)),
      change: async (...given) => {
        const answer = left.shift();
        if (answer !== undefined) return answer;
        await promise;
        return sound.change(...given);
      },
    }));
    const go = (): void => {
      resolve(undefined);
    };
    return { ...reading, book: openTheBook(reading.context), go };
  }

  it("begins anew at once when its first save waited for the deletion", async () => {
    const cells: Cells = new Map();
    const { context, go } = readOnSlowDevice(cells, []);
    await pass(10 * SECOND);
    expect(await deleteHistory(context)).toEqual(DONE);
    go();
    await pass(0);
    const { closed, open } = await readSessions(cells);
    expect(closed).toEqual([]);
    expect(open).toMatchObject([{ startedAt: EVENING + 10 * SECOND, activeSeconds: 0 }]);
  });

  it("begins anew when that save cannot be removed at first", async () => {
    const cells: Cells = new Map();
    const { context, book, go } = readOnSlowDevice(cells, [], [BLOCKED]);
    await pass(10 * SECOND);
    expect(await deleteHistory(context)).toEqual(DONE);
    go();
    await pass(0);
    book.tell({ kind: "touch" });
    await pass(MINUTE);
    const { closed, open } = await readSessions(cells);
    expect(closed).toEqual([]);
    expect(open).toHaveLength(1);
    expect(open[0]?.startedAt).toBeGreaterThanOrEqual(EVENING + 10 * SECOND);
  });

  it("leaves nothing when it was closed, and only that save waited for the deletion", async () => {
    const cells: Cells = new Map();
    const { context, book, go, heard } = readOnSlowDevice(cells, [BLOCKED]);
    await pass(10 * SECOND);
    const closing = book.close();
    await pass(0);
    expect(await deleteHistory(context)).toEqual(DONE);
    go();
    await closing;
    await pass(0);
    expect([...cells]).toEqual([]);
    expect(heard).toEqual([]);
  });
});

describe("a deletion that cannot be done", () => {
  it("waits for no import: it says that books are arriving, and works once they are there", async () => {
    const cells: Cells = new Map();
    await layDown(cells, [["2026-12-20", 30]]);
    const before = new Map(cells);
    const importing = valueOf(await claimShelf(openWindow(cells).context));
    const { context } = openWindow(cells);
    expect(await deleteHistory(context)).toEqual({ ok: false, error: { code: "BOOKS_ARRIVING" } });
    expect(cells).toEqual(before);
    await importing?.release();
    expect(await deleteHistory(context)).toEqual(DONE);
  });

  it("deletes nothing while it cannot learn whether an import goes on", async () => {
    const cells: Cells = new Map();
    await layDown(cells, [["2026-12-20", 30]]);
    const before = new Map(cells);
    const claim: StoragePort["claim"] = () => Promise.resolve(BLOCKED);
    const { context } = openWindow(cells, (sound) => ({ ...sound, claim }));
    expect(await deleteHistory(context)).toEqual(BLOCKED);
    expect(cells).toEqual(before);
  });

  it("keeps imports out while it deletes, and lets them in again", async () => {
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const eraser = context.bodyOf(eraserPort);
    const { erase } = eraser;
    let duringDeletion: unknown = "not asked";
    vi.spyOn(eraser, "erase").mockImplementation(async (choose) => {
      duringDeletion = valueOf(await claimShelf(openWindow(cells).context));
      return erase(choose);
    });
    expect(await deleteHistory(context)).toEqual(DONE);
    expect(duringDeletion).toBeUndefined();
    expect(valueOf(await claimShelf(context))).toBeDefined();
  });

  it("lets imports in again also when the storage refuses, or when a mistake of ours stops it", async () => {
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const erase = vi.spyOn(context.bodyOf(eraserPort), "erase");
    erase.mockResolvedValueOnce(BLOCKED);
    expect(await deleteHistory(context)).toEqual(BLOCKED);
    erase.mockRejectedValueOnce(new Error("a bug"));
    await expect(deleteHistory(context)).rejects.toThrow("a bug");
    expect(valueOf(await claimShelf(context))).toBeDefined();
  });

  /** Lays a sum on a device that only a newer app can read. */
  function laySumOfNewerApp(cells: Cells): void {
    const sum = JSON.stringify({ id: "app", version: 99 });
    cells.set(`${INTERNAL_ID}:${EARLIER_GROWTH.name}:app`, sum);
  }

  it("needs no sum of a newer app when nothing was earned, and leaves it as it is", async () => {
    const cells: Cells = new Map();
    laySumOfNewerApp(cells);
    const before = new Map(cells);
    await layDown(cells, [["2026-12-20", 0]]);
    expect(await deleteHistory(openWindow(cells).context)).toEqual(DONE);
    expect(cells).toEqual(before);
  });

  it("deletes nothing when it has to add to the sum of a newer app", async () => {
    const cells: Cells = new Map();
    await layDown(cells, [["2026-12-20", 30]]);
    laySumOfNewerApp(cells);
    const before = new Map(cells);
    expect(await deleteHistory(openWindow(cells).context)).toMatchObject({
      ok: false,
      error: { code: "RECORD_NEWER" },
    });
    expect(cells).toEqual(before);
  });
});

describe("what is told from the books", () => {
  /** Lays records on a device: each has its kind, its id and its fields. */
  function layRecords(cells: Cells, records: readonly (readonly [string, string, object])[]): void {
    for (const [kind, id, fields] of records) {
      cells.set(`${INTERNAL_ID}:${kind}:${id}`, JSON.stringify({ id, ...fields }));
    }
  }
  const NEWER = { version: 99 };
  const DAMAGED = { version: 1 };
  const book = { version: BOOK.version, title: "T", authors: [], addedAt: 1, isFinished: true };

  /** Deletes, and returns `<kind>:<id>` of everything that is left. */
  async function deleteOn(cells: Cells): Promise<readonly string[]> {
    expect(await deleteHistory(openWindow(cells).context)).toEqual(DONE);
    return [...cells.keys()].map((key) => key.replace(`${INTERNAL_ID}:`, ""));
  }

  it("goes for a book off the shelf with every edition of it and their places", async () => {
    const cells: Cells = new Map();
    const recording = { version: EDITION.version, medium: "audio", format: "m4b" };
    layRecords(cells, [
      ["book", "off", { ...book, isOnShelf: false }],
      ["book", "on", { ...book, isOnShelf: true }],
      ["edition", "off-audio", { ...recording, bookId: "off" }],
      ["edition", "on-audio", { ...recording, bookId: "on" }],
      // A place says what was read also when it cannot be read itself.
      ["place", "off-audio", DAMAGED],
      ["place", "on-audio", DAMAGED],
    ]);
    expect(await deleteOn(cells)).toEqual(["book:on", "edition:on-audio", "place:on-audio"]);
  });

  it("goes also when its edition cannot be read or its book is missing", async () => {
    const cells: Cells = new Map();
    const recording = { version: EDITION.version, medium: "audio", format: "m4b" };
    layRecords(cells, [
      ["book", "off", { ...book, isOnShelf: false }],
      ["edition", "unread", { version: 99, bookId: "off" }],
      ["edition", "damaged", { version: EDITION.version, bookId: "off", medium: 7 }],
      ["edition", "lost", { ...recording, bookId: "nobody" }],
      ...["unread", "damaged", "lost", "nobody"].map((id) => ["place", id, DAMAGED] as const),
    ]);
    expect(await deleteOn(cells)).toEqual([]);
  });

  it("stays of an edition that cannot be read, as long as it may belong to a book on the shelf", async () => {
    const cells: Cells = new Map();
    layRecords(cells, [
      ["book", "off", { ...book, isOnShelf: false }],
      ["book", "on", { ...book, isOnShelf: true }],
      ["edition", "unread", NEWER],
      ["place", "unread", DAMAGED],
      ["place", "nobody", DAMAGED],
    ]);
    expect(await deleteOn(cells)).toEqual(["book:on", "edition:unread", "place:unread"]);
  });

  it("goes also when it cannot be read, but not for a book that may be on the shelf", async () => {
    const cells: Cells = new Map();
    layRecords(cells, [
      ...["session", "openSession", "fact"].flatMap((kind) => [
        [kind, "damaged", DAMAGED] as const,
        [kind, "newer", NEWER] as const,
      ]),
      ["book", "off", { ...book, isOnShelf: false }],
      ["edition", "off", NEWER],
      ["book", "unknown", { ...book, isOnShelf: "?" }],
      ["edition", "unknown", NEWER],
    ]);
    expect(await deleteOn(cells)).toEqual(["book:unknown", "edition:unknown"]);
  });
});
