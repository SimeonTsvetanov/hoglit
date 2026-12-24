// The mark of a book that is being opened, and what the next start makes of it.
import { valueOf } from "@app/core/contracts/kit";
import { BOOK } from "@app/core/library";
import { describe, expect, it } from "vitest";
import { findHeldBack } from "./find-held-back.ts";
import { markUnshown } from "./mark-unshown.ts";
import { UNSHOWN_BOOK } from "./records.ts";
import { type MadeUpWindow, startWindow, TITLE } from "./test/made-up-reader.ts";

const mark = ({ context, bookId }: MadeUpWindow, page = new EventTarget()) =>
  markUnshown(context, bookId, page);

/** Leaves the mark of an app that ended while it opened a book. */
async function leaveMark({ storage, bookId }: MadeUpWindow, id: string, of = bookId) {
  valueOf(await storage.change(UNSHOWN_BOOK, id, () => ({ bookId: of })));
}

const marksIn = async ({ storage }: MadeUpWindow): Promise<number> =>
  valueOf(await storage.list(UNSHOWN_BOOK)).records.length;

/** Ends a window in the middle, and starts the app on the same device again. */
const startAgain = ({ cells }: MadeUpWindow): Promise<MadeUpWindow> =>
  startWindow({ cells: new Map(cells) });

describe("the mark of a book that is being opened", () => {
  it("stands from before the opening until it is taken away", async () => {
    const window = await startWindow();
    const unmark = await mark(window);
    expect(await marksIn(window)).toBe(1);
    await unmark();
    await unmark();
    expect(await marksIn(window)).toBe(0);
  });

  it("goes when the reader leaves the page, because that is no sudden end", async () => {
    const window = await startWindow();
    const page = new EventTarget();
    await mark(window, page);
    page.dispatchEvent(new Event("pagehide"));
    await expect.poll(() => marksIn(window)).toBe(0);
  });

  it("goes also when the page is left while it is being written", async () => {
    const window = await startWindow();
    const page = new EventTarget();
    const marking = mark(window, page);
    page.dispatchEvent(new Event("pagehide"));
    await (
      await marking
    )();
    expect(await marksIn(window)).toBe(0);

    const { promise: written, resolve: tellWritten } = Promise.withResolvers<undefined>();
    const slow = await startWindow({
      disturb: ({ change }) => ({
        change: async (...asked) => {
          const answer = change(...asked);
          page.dispatchEvent(new Event("pagehide"));
          tellWritten(undefined);
          return answer;
        },
      }),
    });
    void mark(slow, page);
    await written;
    await expect.poll(() => marksIn(slow)).toBe(0);
  });

  it("belongs to one opening: the first to finish leaves the other one marked", async () => {
    const window = await startWindow();
    const [unmarkFirst, unmarkSecond] = [await mark(window), await mark(window)];
    await unmarkSecond();
    expect(await marksIn(window)).toBe(1);
    await unmarkFirst();
    expect(await marksIn(window)).toBe(0);
  });

  it("is claimed until it is gone, and not any longer", async () => {
    const claimedAtRemoval: boolean[] = [];
    let markId = "";
    const window = await startWindow({
      disturb: ({ claim, remove }) => ({
        claim: (kind, id) => {
          markId = id;
          return claim(kind, id);
        },
        remove: async (kind, id) => {
          claimedAtRemoval.push(valueOf(await claim(kind, id)) === undefined);
          return remove(kind, id);
        },
      }),
    });
    const unmark = await mark(window);
    await unmark();
    expect(claimedAtRemoval).toEqual([true]);
    expect(valueOf(await window.storage.claim(UNSHOWN_BOOK, markId))).toBeDefined();
  });

  it("is claimed before it is written, or another window would take it for one left behind", async () => {
    const claimedAtWriting: boolean[] = [];
    let markId = "";
    const window = await startWindow({
      disturb: ({ claim, change }) => ({
        claim: async (kind, id) => {
          markId = id;
          await new Promise((resolve) => setTimeout(resolve)); // the browser takes its time
          return claim(kind, id);
        },
        change: async (kind, id, next) => {
          claimedAtWriting.push(valueOf(await claim(UNSHOWN_BOOK, markId)) === undefined);
          return change(kind, id, next);
        },
      }),
    });
    await mark(window);
    expect(claimedAtWriting).toEqual([true]);
  });

  it("keeps no book closed when the storage refuses it", async () => {
    const refuse = () => Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } } as const);
    const window = await startWindow({
      disturb: () => ({ change: refuse, remove: refuse, claim: refuse }),
    });
    const unmark = await mark(window);
    await expect(unmark()).resolves.toBeUndefined();
  });
});

describe("the next start", () => {
  it.each([
    ["is about to open that book", (bookId: string) => bookId],
    ["opens none", () => undefined],
  ])("finds the book that has ended the app when it %s, and only once", async (_, opening) => {
    const ended = await startWindow();
    await mark(ended);
    const { bookId, context } = await startAgain(ended);
    expect(await findHeldBack(opening(bookId), context)).toEqual({
      name: "full.reader",
      bookId,
      title: TITLE,
    });
    expect(await findHeldBack(opening(bookId), context)).toBeUndefined();
  });

  it("finds nothing when the last book was shown, or none was ever opened", async () => {
    const window = await startWindow();
    const { bookId, context } = window;
    expect(await findHeldBack(bookId, context)).toBeUndefined();
    await (
      await mark(window)
    )();
    expect(await findHeldBack(bookId, context)).toBeUndefined();
  });

  it("does not hold back another book, and still knows the first one later", async () => {
    const ended = await startWindow();
    await mark(ended);
    const { bookId, context } = await startAgain(ended);
    expect(await findHeldBack("another", context)).toBeUndefined();
    expect(await findHeldBack(undefined, context)).toMatchObject({ bookId });
  });

  it("leaves a book alone that another window is opening at this moment", async () => {
    const window = await startWindow();
    const unmark = await mark(window);
    expect(await findHeldBack(window.bookId, window.context)).toBeUndefined();
    expect(await marksIn(window)).toBe(1);
    await unmark();
  });

  it("does not speak of a book that has left the shelf, and still finds the next one", async () => {
    const window = await startWindow();
    const { storage, bookId, context } = window;
    const book = valueOf(await storage.read(BOOK, bookId));
    if (book === undefined) throw new Error("The made-up window has no book. Lay one in it.");
    await storage.change(BOOK, "off", () => ({ ...book, isOnShelf: false }));
    await leaveMark(window, "1", "off");
    await leaveMark(window, "2");
    expect(await findHeldBack(undefined, context)).toMatchObject({ bookId });
    expect(await marksIn(window)).toBe(0);
  });

  it("finds the book it is asked for behind the mark of another one", async () => {
    const window = await startWindow();
    await leaveMark(window, "1", "another");
    await leaveMark(window, "2");
    expect(await findHeldBack(window.bookId, window.context)).toMatchObject({
      bookId: window.bookId,
    });
    expect(await marksIn(window)).toBe(1);
  });

  it("forgets every mark of the book, or the reader would hear of it once more", async () => {
    const window = await startWindow();
    await leaveMark(window, "1");
    await leaveMark(window, "2");
    expect(await findHeldBack(undefined, window.context)).toMatchObject({ bookId: window.bookId });
    expect(await marksIn(window)).toBe(0);
  });

  it("holds back a book that cannot be read, because it would open all the same", async () => {
    const window = await startWindow({
      disturb: ({ read }) => ({
        read: (kind, id) =>
          kind.name === BOOK.name
            ? Promise.resolve({ ok: false, error: { code: "RECORD_DAMAGED" } })
            : read(kind, id),
      }),
    });
    await leaveMark(window, "1");
    expect(await findHeldBack(window.bookId, window.context)).toEqual({
      name: "full.reader",
      bookId: window.bookId,
      title: undefined,
    });
  });

  it("does not blame a book that another window has shown in the meantime", async () => {
    const other: { unmark?: () => Promise<void> } = {};
    const window = await startWindow({
      disturb: ({ list }) => ({
        list: async (kind) => {
          const listed = await list(kind);
          await other.unmark?.();
          return listed;
        },
      }),
    });
    other.unmark = await mark(window);
    expect(await findHeldBack(window.bookId, window.context)).toBeUndefined();
  });
});
