// What the recorder and the rest of the app hear of an open book, over a storage in memory and with a clock that the test
// moves. The book has ten pages of 200 words, and chapters on the pages 0, 3 and 6.
import type { Outline } from "@app/core/contracts";
import { PLAIN_DRESS, valueOf } from "@app/core/contracts/kit";
import { BOOK, EDITION } from "@app/core/library";
import { FACT, OPEN_SESSION, SESSION } from "@app/core/sessions";
import type { StoragePort } from "@app/platform/storage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type BookSession, recordSession } from "./record-session.ts";
import {
  createPages,
  entriesAt,
  LAST_PAGE,
  type MadeUpWindow,
  OUTLINE,
  pageStart,
  startWindow,
} from "./test/made-up-reader.ts";

/** 2026-12-23, 20:00 in Sofia. */
const EVENING = Date.UTC(2026, 11, 23, 18);
/** More than enough for a page. */
const PAGE_SECONDS = 60;
const ANY_ID: unknown = expect.any(String);

beforeEach(() => {
  vi.useFakeTimers({ now: EVENING });
});
afterEach(() => {
  vi.useRealTimers();
});

const pass = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1_000);

/** A book that is open in a window, and a reader who turns its pages. */
async function openAt(window: MadeUpWindow, page: number) {
  const { storage, bookId, context } = window;
  const edition = valueOf(await storage.read(EDITION, bookId));
  if (edition === undefined) throw new Error("The window has no book. See startWindow.");
  const pages = valueOf(
    await createPages().openPages({
      // because the made-up pages draw nothing, and read nothing of the book
      host: new EventTarget() as HTMLElement,
      publication: undefined as never,
      place: pageStart(page),
      dress: PLAIN_DRESS,
      onTap: () => undefined,
    }),
  );
  const session: BookSession = recordSession(context, { edition, pages, close: pages.close });
  return {
    session,
    /** Turns so many times, each after so many seconds. */
    turn: async (times: number, seconds = PAGE_SECONDS, way: "forward" | "back" = "forward") => {
      for (let turn = 0; turn < times; turn += 1) {
        await pass(seconds);
        session.turned(valueOf(await pages.turn(way)));
      }
      await pass(0);
    },
    jump: async (to: number) => {
      session.jumped(valueOf(await pages.goTo(pageStart(to))));
    },
    close: async () => {
      session.close();
      await pass(0);
    },
  };
}

/** Returns the names of the events that were sent, in their order. */
const namesOf = ({ sent }: MadeUpWindow): readonly string[] => sent.map(({ name }) => name);
const timesFinished = (window: MadeUpWindow): number =>
  namesOf(window).filter((name) => name === "book.finished").length;

/** Does what `feature.library` does when it hears that a book is finished. */
async function keepFinished({ storage, bookId }: MadeUpWindow): Promise<void> {
  const book = valueOf(await storage.read(BOOK, bookId));
  if (book === undefined) throw new Error("The window has no book. See startWindow.");
  valueOf(await storage.change(BOOK, bookId, () => ({ ...book, isFinished: true })));
}

describe("one evening with a book", () => {
  it("is one session with every field, without the time in which the page was hidden", async () => {
    const window = await startWindow();
    const { session, turn, jump, close } = await openAt(window, 0);
    await turn(2);
    await pass(30);
    session.hide();
    await pass(600);
    session.show();
    await pass(240);
    session.touch();
    await pass(240);
    await jump(6);
    await pass(10);
    await close();
    expect(valueOf(await window.storage.list(OPEN_SESSION)).records).toEqual([]);
    expect(valueOf(await window.storage.list(SESSION)).records).toEqual([
      {
        id: ANY_ID,
        version: 16,
        editionId: window.bookId,
        mode: "read",
        startedAt: EVENING,
        endedAt: EVENING + 1_240_000,
        day: "2026-12-23",
        timeZone: "Europe/Sofia",
        utcOffsetMinutes: 120,
        activeSeconds: 640,
        idleSeconds: 600,
        from: pageStart(0),
        to: pageStart(6),
        words: 400,
        wordSeconds: 120,
        audioSeconds: 0,
        playbackSpeed: null,
        appVersion: "0.1.0",
      },
    ]);
    expect(window.told).toEqual([]);
  });

  it("leaves the end of the session to the recorder", async () => {
    const window = await startWindow();
    const { turn, close } = await openAt(window, 0);
    await turn(1);
    await close();
    expect(namesOf(window)).toEqual([]);
  });
});

describe("the end of a chapter", () => {
  it("is sent with the turn that leaves it, and with the end of the book", async () => {
    const window = await startWindow();
    const { turn } = await openAt(window, 0);
    await turn(2);
    expect(window.sent).toEqual([]);
    await turn(1);
    expect(window.sent).toEqual([{ name: "chapter.ended", payload: { editionId: window.bookId } }]);
    await turn(6);
    expect(namesOf(window)).toEqual([
      "chapter.ended",
      "chapter.ended",
      "chapter.ended",
      "book.finished",
    ]);
  });

  it("is sent once with a turn that ends two, the last one with the book", async () => {
    const window = await startWindow({ outline: { ...OUTLINE, contents: entriesAt(0, 900) } });
    await (await openAt(window, 8)).turn(1);
    expect(namesOf(window)).toEqual(["chapter.ended", "book.finished"]);
  });

  it("is not sent for pages that are skipped", async () => {
    const window = await startWindow();
    const { turn, close } = await openAt(window, 0);
    await turn(LAST_PAGE, 1);
    await close();
    expect(window.sent).toEqual([]);
    expect(valueOf(await window.storage.list(SESSION)).records).toMatchObject([{ words: 0 }]);
  });

  it.each<[string, Outline | "nothing"]>([
    ["has no contents", { ...OUTLINE, contents: [] }],
    ["has one entry", { ...OUTLINE, contents: entriesAt(0) }],
    ["was not counted", "nothing"],
  ])("is never sent for a book that %s, but the end of the book is", async (_what, outline) => {
    const window = await startWindow({ outline });
    const { turn } = await openAt(window, 0);
    await turn(LAST_PAGE);
    expect(window.sent).toEqual([{ name: "book.finished", payload: { bookId: window.bookId } }]);
  });
});

describe("the end of the book", () => {
  it("becomes one fact, with its day", async () => {
    const window = await startWindow();
    await (await openAt(window, 7)).turn(2);
    await pass(0);
    expect(valueOf(await window.storage.list(FACT)).records).toMatchObject([
      { what: "book.finished", day: "2026-12-23", details: { bookId: window.bookId } },
    ]);
  });

  it("is sent once while the book is open, also when its last page is read twice", async () => {
    const window = await startWindow();
    const { session, turn, close } = await openAt(window, 7);
    await turn(2);
    await turn(1, PAGE_SECONDS, "back");
    await turn(2);
    session.hide();
    session.show();
    await close();
    expect(timesFinished(window)).toBe(1);
  });

  it("is sent when somebody looks back two pages from the last page but one", async () => {
    const window = await startWindow();
    const { turn } = await openAt(window, 7);
    await turn(1);
    await turn(1, PAGE_SECONDS, "back");
    await turn(1, 2, "back");
    await turn(3, 2);
    expect(timesFinished(window)).toBe(1);
  });

  it("is not sent again when the book is opened and read to its end another day", async () => {
    const window = await startWindow();
    const first = await openAt(window, 7);
    await first.turn(2);
    await first.close();
    await keepFinished(window);
    const again = await openAt(await startWindow({ cells: window.cells }), 7);
    await again.turn(2);
    await again.close();
    const facts = valueOf(await window.storage.list(FACT)).records;
    expect(facts.map(({ what }) => what)).toEqual(["book.finished"]);
  });

  it("is sent once by two windows that were open before either came to it", async () => {
    const one = await startWindow();
    const other = await startWindow({ cells: one.cells });
    const [inOne, inOther] = [await openAt(one, 8), await openAt(other, 8)];
    await inOne.turn(1);
    await keepFinished(one);
    await inOther.turn(1);
    await pass(0);
    expect([timesFinished(one), timesFinished(other)]).toEqual([1, 0]);
  });

  it("is not sent for a jump to the last page, and is for who reads on from a jump", async () => {
    const window = await startWindow();
    const { jump, turn, session } = await openAt(window, 0);
    await jump(LAST_PAGE);
    await turn(1); // a tap at the end, where nothing moves
    session.hide();
    session.show();
    expect(timesFinished(window)).toBe(0);
    await jump(8);
    await turn(1);
    await pass(0);
    expect(timesFinished(window)).toBe(1);
  });

  it.each<[string, (book: Awaited<ReturnType<typeof openAt>>) => void | Promise<void>]>([
    ["closed", ({ close }) => close()],
    [
      "hidden",
      ({ session }) => {
        session.hide();
      },
    ],
    ["tapped to go on", ({ turn }) => turn(1, 0)],
    ["turned back", ({ turn }) => turn(1, 0, "back")],
    ["left by a jump", ({ jump }) => jump(0)],
  ])("is sent when a book that opens on its last page is read there and %s", async (_what, end) => {
    const window = await startWindow();
    const book = await openAt(window, LAST_PAGE);
    await pass(PAGE_SECONDS);
    expect(window.sent).toEqual([]);
    await end(book);
    await pass(0);
    expect(timesFinished(window)).toBe(1);
  });

  it("is not sent for time in which the page was hidden", async () => {
    const window = await startWindow();
    const { session, close } = await openAt(window, LAST_PAGE);
    await pass(1);
    session.hide();
    await pass(3_600);
    await close();
    expect(window.sent).toEqual([]);
  });

  const withoutBooks = ({ read }: StoragePort): Partial<StoragePort> => ({
    read: (kind, id) =>
      kind.name === BOOK.name
        ? Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } })
        : read(kind, id),
  });
  it("is sent when nobody can read whether the book is finished", async () => {
    const window = await startWindow({ disturb: withoutBooks });
    await (await openAt(window, 8)).turn(1);
    await pass(0);
    expect(timesFinished(window)).toBe(1);
  });

  it("is not sent for a book whose record was deleted meanwhile", async () => {
    const window = await startWindow();
    const { turn } = await openAt(window, 8);
    valueOf(await window.storage.remove(BOOK, window.bookId));
    await turn(1);
    await pass(0);
    expect(timesFinished(window)).toBe(0);
  });
});
