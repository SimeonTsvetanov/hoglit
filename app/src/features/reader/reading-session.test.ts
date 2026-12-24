// That what a reader does reaches the session: taps, a jump, the page out of sight. What follows from it is tested in
// record-session.test.ts and beside what-was-read.ts.
import { PLAIN_DRESS, valueOf } from "@app/core/contracts/kit";
import { OPEN_SESSION, SESSION } from "@app/core/sessions";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LONGEST_PAUSE_MS } from "../../shell/layers/index.ts";
import { type ReadingView, startReading } from "./reading.ts";
import {
  createPages,
  type MadeUpPages,
  type MadeUpWindow,
  pageStart,
  startWindow,
} from "./test/made-up-reader.ts";

/** The pages of the test that runs now. */
let pages: MadeUpPages;
vi.mock(import("@app/engines/pages"), async (importOriginal) => ({
  ...(await importOriginal()),
  pageRenderer: { open: (options) => pages.openPages(options) },
}));

beforeEach(() => {
  pages = createPages();
  vi.useFakeTimers({ now: new Date("2026-03-02T10:00:00Z") }); // a session ends at midnight, wherever the test runs
  vi.stubGlobal("window", new EventTarget());
});
afterEach(() => {
  vi.useRealTimers();
});

const pass = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1_000);

function begin({ context, bookId }: MadeUpWindow) {
  const views: ReadingView[] = [];
  const reading = startReading(context, {
    bookId,
    host: new EventTarget() as HTMLElement, // because the made-up pages draw nothing
    dress: PLAIN_DRESS,
    onView: (view) => views.push(view),
  });
  return { reading, views };
}

/** Returns the only session on the device, ended or not. */
async function sessionIn({ storage }: MadeUpWindow) {
  const ended = valueOf(await storage.list(SESSION)).records;
  const open = valueOf(await storage.list(OPEN_SESSION)).records;
  expect(ended.length + open.length).toBe(1);
  return ended[0] ?? open[0];
}

describe("the session of a reading", () => {
  it("begins with the first page, at the place where the book opens, and ends with the book", async () => {
    const window = await startWindow();
    const { reading } = begin(window);
    await pass(1);
    expect(valueOf(await window.storage.list(OPEN_SESSION)).records).toMatchObject([
      { editionId: window.bookId, from: pageStart(0) },
    ]);
    reading.close();
    await pass(0);
    expect(valueOf(await window.storage.list(SESSION)).records).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("hears a turn, and a tap in the middle as a touch", async () => {
    const window = await startWindow();
    const { reading } = begin(window);
    await pass(LONGEST_PAUSE_MS / 1_000);
    pages.tap(0.8);
    await pass(240);
    pages.tap(0.5);
    await pass(240);
    reading.close();
    await pass(0);
    const session = await sessionIn(window);
    expect(session).toMatchObject({ to: pageStart(1), activeSeconds: 480, idleSeconds: 0 });
  });

  it("hears a turn that fails as a touch, because somebody is there", async () => {
    const window = await startWindow();
    const { reading } = begin(window);
    await pass(240);
    pages.failNext = true;
    pages.tap(0.8);
    await pass(240);
    reading.close();
    await pass(0);
    expect(await sessionIn(window)).toMatchObject({ to: pageStart(0), activeSeconds: 480 });
  });

  it("hears a jump, whose words were not read, and the place is kept", async () => {
    const window = await startWindow();
    const { reading } = begin(window);
    await pass(200); // long enough to read all that the jump leaves out
    await reading.jump(pageStart(6));
    reading.close();
    await pass(0);
    expect(await sessionIn(window)).toMatchObject({ to: pageStart(6), words: 0 });
    expect(window.sent.map(({ name }) => name)).toEqual(["position.changed"]);
  });

  it("does not count while the page is out of sight, also when it was so before the book opened", async () => {
    const window = await startWindow();
    const { reading } = begin(window);
    reading.hide();
    await pass(100);
    reading.show();
    await pass(10);
    reading.hide();
    await pass(100);
    reading.close();
    await pass(0);
    expect(await sessionIn(window)).toMatchObject({ activeSeconds: 10, idleSeconds: 200 });
  });

  it("counts from the beginning when the page is in front again before the book has opened", async () => {
    const window = await startWindow();
    const { reading } = begin(window);
    reading.hide();
    reading.show();
    await pass(100);
    reading.close();
    await pass(0);
    expect(await sessionIn(window)).toMatchObject({ activeSeconds: 100, idleSeconds: 0 });
  });

  it("is none for a book that is closed before it opens", async () => {
    const window = await startWindow();
    begin(window).reading.close();
    await pass(1);
    expect(valueOf(await window.storage.list(OPEN_SESSION)).records).toEqual([]);
    expect(valueOf(await window.storage.list(SESSION)).records).toEqual([]);
  });

  it("does not keep a book closed when the storage refuses it, and the reader is told once", async () => {
    const refusal = { ok: false, error: { code: "STORAGE_FULL" } } as const;
    const window = await startWindow({
      disturb: ({ change }) => ({
        change: (kind, id, next) =>
          kind.name === OPEN_SESSION.name ? Promise.resolve(refusal) : change(kind, id, next),
      }),
    });
    const { views } = begin(window);
    await pass(LONGEST_PAUSE_MS / 1_000);
    pages.tap(0.8);
    await pass(120);
    expect(views.at(-1)).toEqual({ state: "open", failure: undefined });
    expect(window.told).toEqual([{ code: "STORAGE_FULL" }]);
  });
});
