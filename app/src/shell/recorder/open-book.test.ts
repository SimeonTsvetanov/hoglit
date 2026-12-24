// What is stored while a book is open and when it closes, over the memory body and with a clock that the test moves.
import { OPEN_SESSION } from "@app/core/sessions";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BEGINNING,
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

const ANY_ID: unknown = expect.any(String);

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("a book that is read and closed", () => {
  it("is one session with everything that was told, and its end is sent once", async () => {
    const cells: Cells = new Map();
    const { context, heard } = openWindow(cells);
    const book = openTheBook(context);
    await pass(2 * MINUTE);
    book.tell({ kind: "turn", to: placeAt(1_000), outline: OUTLINE });
    await pass(4 * MINUTE);
    book.tell({ kind: "touch" });
    await pass(6 * MINUTE);
    book.tell({ kind: "jump", to: placeAt(5_000) });
    await book.close();
    await pass(0);
    const kept = await readSessions(cells);
    expect(kept.open).toEqual([]);
    expect(kept.closed).toEqual([
      {
        id: ANY_ID,
        version: 16,
        editionId: "e1",
        mode: "read",
        startedAt: EVENING,
        endedAt: EVENING + 12 * MINUTE,
        day: "2026-12-23",
        timeZone: "Europe/Sofia",
        utcOffsetMinutes: 120,
        activeSeconds: 11 * 60,
        idleSeconds: 60,
        from: BEGINNING,
        to: placeAt(5_000),
        words: 200,
        wordSeconds: 120,
        audioSeconds: 0,
        playbackSpeed: null,
        appVersion: "0.1.0",
      },
    ]);
    const id = kept.closed[0]?.id;
    expect(heard).toEqual([{ sessionId: id, editionId: "e1", activeSeconds: 11 * 60 }]);
  });

  it("is closed once, whatever is told or asked afterwards", async () => {
    const cells: Cells = new Map();
    const { context, heard } = openWindow(cells);
    const book = openTheBook(context);
    await pass(10 * SECOND);
    void book.close();
    book.tell({ kind: "show" });
    expect(vi.getTimerCount()).toBe(0);
    await pass(10 * MINUTE);
    await book.close();
    const { closed } = await readSessions(cells);
    expect(secondsOf(closed)).toEqual([10]);
    expect(heard).toHaveLength(1);
  });

  it("is two sessions when midnight lies between, each with an end of its own", async () => {
    vi.setSystemTime(MIDNIGHT - 2 * MINUTE);
    const cells: Cells = new Map();
    const { context, heard } = openWindow(cells);
    const book = openTheBook(context);
    await pass(3 * MINUTE);
    const { closed, open: goesOn } = await readSessions(cells);
    expect(closed.map(({ day }) => day)).toEqual(["2026-12-23"]);
    expect(goesOn).toMatchObject([{ day: "2026-12-24", continues: closed[0]?.id }]);
    expect(heard).toHaveLength(1);
    await pass(2 * MINUTE);
    await book.close();
    await pass(0);
    expect(secondsOf((await readSessions(cells)).closed)).toEqual([120, 180]);
    expect(heard.map(({ activeSeconds }) => activeSeconds)).toEqual([120, 180]);
  });
});

describe("the time on the open page", () => {
  it("is active time alone, and begins anew with a turn", async () => {
    const book = openTheBook(openWindow(new Map()).context);
    await pass(10 * SECOND);
    expect(book.msOnPage()).toBe(10 * SECOND);
    book.tell({ kind: "hide" });
    await pass(MINUTE);
    expect(book.msOnPage()).toBe(10 * SECOND);
    book.tell({ kind: "show" });
    await pass(20 * MINUTE);
    expect(book.msOnPage()).toBe(5 * MINUTE + 10 * SECOND);
    book.tell({ kind: "turn", to: placeAt(1_000), outline: OUTLINE });
    expect(book.msOnPage()).toBe(0);
    await book.close();
    expect(book.msOnPage()).toBe(0);
  });
});

describe("a page that is hidden", () => {
  it("has no timer, and is saved at that moment and not again", async () => {
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const book = openTheBook(context);
    await pass(10 * SECOND);
    expect(vi.getTimerCount()).toBe(1);
    book.tell({ kind: "hide" });
    await pass(0);
    expect(vi.getTimerCount()).toBe(0);
    const [saved] = [...cells.values()];
    expect(secondsOf((await readSessions(cells)).open)).toEqual([10]);
    await pass(10 * MINUTE);
    expect([...cells.values()]).toEqual([saved]);
  });

  it("counts again from the moment when it is shown, and has one timer however often that is told", async () => {
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const book = openTheBook(context);
    book.tell({ kind: "hide" });
    await pass(10 * MINUTE);
    book.tell({ kind: "show" });
    book.tell({ kind: "show" });
    expect(vi.getTimerCount()).toBe(1);
    await pass(30 * SECOND);
    const { open: saved } = await readSessions(cells);
    expect(saved).toMatchObject([{ activeSeconds: 30, idleSeconds: 600 }]);
  });

  it("counts no time after a turn that ends a moment later, and saves its place", async () => {
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const book = openTheBook(context);
    await pass(10 * SECOND);
    book.tell({ kind: "hide" });
    book.tell({ kind: "turn", to: placeAt(1_000), outline: OUTLINE });
    await pass(0);
    expect(vi.getTimerCount()).toBe(0);
    expect((await readSessions(cells)).open).toMatchObject([{ to: placeAt(1_000) }]);
    await pass(10 * MINUTE);
    await book.close();
    const { closed } = await readSessions(cells);
    expect(closed).toMatchObject([{ activeSeconds: 10, idleSeconds: 600, to: placeAt(1_000) }]);
  });
});

describe("a history that is deleted in another window", () => {
  const forget = async (cells: Cells): Promise<void> => {
    const { open: found } = await readSessions(cells);
    for (const { id } of found) await createMemoryStorage({ cells }).remove(OPEN_SESSION, id);
  };

  it("does not come back, and who still reads has a new session from there on", async () => {
    const cells: Cells = new Map();
    const { context, heard } = openWindow(cells);
    const book = openTheBook(context);
    await pass(MINUTE);
    book.tell({ kind: "turn", to: placeAt(1_000), outline: OUTLINE });
    const [before] = (await readSessions(cells)).open;
    await forget(cells);
    await pass(30 * SECOND);
    const [after] = (await readSessions(cells)).open;
    expect(after?.id).not.toBe(before?.id);
    expect(after).toMatchObject({ activeSeconds: 0, words: 0, from: placeAt(1_000) });
    await pass(20 * SECOND);
    await book.close();
    await pass(0);
    expect(secondsOf((await readSessions(cells)).closed)).toEqual([20]);
    expect(heard).toHaveLength(1);
  });

  it("does not come back as a part that midnight had ended", async () => {
    vi.setSystemTime(MIDNIGHT - 20 * SECOND);
    const cells: Cells = new Map();
    const { context } = openWindow(cells);
    const book = openTheBook(context);
    await pass(10 * SECOND);
    await forget(cells);
    await pass(MINUTE);
    await book.close();
    expect((await readSessions(cells)).closed.map(({ day }) => day)).toEqual(["2026-12-24"]);
  });

  it.each([
    ["between the last save and the closing", 0],
    ["while a save is under way when the book is closed", 1],
  ])("does not come back when it happens %s", async (_when, saves) => {
    const cells: Cells = new Map();
    const { context, heard } = openWindow(cells);
    const book = openTheBook(context);
    await pass(10 * SECOND);
    await forget(cells);
    if (saves > 0) book.tell({ kind: "hide" });
    await book.close();
    await pass(0);
    expect(cells.size).toBe(0);
    expect(heard).toEqual([]);
  });
});
