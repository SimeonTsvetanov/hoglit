import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import { SESSION } from "@app/core/sessions";
import { storagePort } from "@app/platform/storage";
import { type OpenSound, openSound } from "@app/engines/player";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { describe, expect, it, vi } from "vitest";
import { findReached, goToStart, markFinished } from "./reading-state.ts";

const at = (charactersBefore: number) => ({
  chapter: 0,
  charactersBefore,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: charactersBefore / 1000,
});

/** A book of 1000 letters that was read to the 620th, and then opened at the 300th. */
async function start() {
  const storage = createMemoryStorage();
  const send = vi.fn();
  // because reading-state.ts asks for no other port
  const context = {
    bodyOf: (port: unknown) => (port === storagePort ? storage : undefined),
    send,
  } as unknown as ModuleContext;
  const outline = {
    countingRule: 1,
    chapters: [{ characters: 1000, words: 200 }],
    contents: [],
  };
  const edition = { bookId: "sea", medium: "text", format: "epub", outline } as const;
  valueOf(await storage.change(EDITION, "sea", () => edition));
  const book = { title: "Sea", authors: [], addedAt: 1, isOnShelf: true, isFinished: true };
  valueOf(await storage.change(BOOK, "sea", () => book));
  await readTo(storage, 620);
  await readTo(storage, 300);
  valueOf(await storage.change(PLACE, "sea", () => ({ locator: at(300), movedAt: 1 })));
  return { storage, context, send };
}

async function readTo(storage: ReturnType<typeof createMemoryStorage>, place: number) {
  const session = {
    editionId: "sea",
    startedAt: 0,
    endedAt: 60_000,
    day: "2026-12-23",
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    activeSeconds: 60,
    from: at(0),
    to: at(place),
    words: 10,
    wordSeconds: 60,
    mode: "read" as const,
    idleSeconds: 0,
    audioSeconds: 0,
    playbackSpeed: 1,
    appVersion: "1.0.0",
  };
  valueOf(await storage.add(SESSION, `to ${String(place)}`, session));
}

describe("From the start", () => {
  it("opens at the first letter, and the farthest place is found again", async () => {
    const { storage, context, send } = await start();
    expect(await findReached(context, "sea")).toMatchObject({ percent: 62, isFarther: true });
    valueOf(await goToStart(context, { id: "sea", medium: "text" }));
    expect(valueOf(await storage.read(PLACE, "sea"))?.locator).toMatchObject({
      charactersBefore: 0,
    });
    expect(send).toHaveBeenCalledWith("position.changed", { editionId: "sea" });
    const reached = await findReached(context, "sea");
    expect(reached).toMatchObject({ percent: 62, isFarther: true, locator: at(620) });
  });

  it("closes a recording that is open before it writes, because that keeps its own place then", async () => {
    const { storage, context } = await start();
    const close = vi.fn(async () => {
      valueOf(await storage.change(PLACE, "sea", () => ({ locator: at(620), movedAt: 2 })));
    });
    // because nothing here asks for more of it
    openSound.replace({ about: { bookId: "sea" }, close } as unknown as OpenSound);
    valueOf(await goToStart(context, { id: "sea", medium: "audio" }));
    expect(close).toHaveBeenCalledOnce();
    expect(openSound.current()).toBeUndefined();
    expect(valueOf(await storage.read(PLACE, "sea"))?.locator.charactersBefore).toBe(0);
  });

  it("knows of no place behind the one of now when the sessions are deleted", async () => {
    const { storage, context } = await start();
    valueOf(await storage.change(PLACE, "sea", () => ({ locator: at(700), movedAt: 2 })));
    expect(await findReached(context, "sea")).toBeUndefined();
  });
});

describe("a book marked by hand", () => {
  it("is finished by the event that the end of a book sends", async () => {
    const { context, send } = await start();
    expect(await markFinished(context, "sea", true)).toBeUndefined();
    expect(send).toHaveBeenCalledWith("book.finished", { bookId: "sea" });
  });

  it("is not finished again, and keeps the rest of its record", async () => {
    const { storage, context, send } = await start();
    expect(await markFinished(context, "sea", false)).toBeUndefined();
    const book = valueOf(await storage.read(BOOK, "sea"));
    expect(book).toMatchObject({ title: "Sea", isFinished: false });
    expect(send).not.toHaveBeenCalled();
  });
});
