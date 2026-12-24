// A book from the tap on its cover to the way back, without a window: what is drawn is tested in tests/e2e/pages/reader.
import { PLAIN_DRESS, valueOf } from "@app/core/contracts/kit";
import { EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { StoragePort } from "@app/platform/storage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LONGEST_PAUSE_MS } from "../../shell/layers/index.ts";
import { type Reading, type ReadingView, startReading } from "./reading.ts";
import { UNSHOWN_BOOK } from "./records.ts";
import {
  createPages,
  type MadeUpPages,
  type MadeUpWindow,
  MISTAKE,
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
  vi.useFakeTimers({ toFake: ["performance", "Date"] });
  vi.stubGlobal("window", new EventTarget());
});
afterEach(() => {
  vi.useRealTimers();
});

const refuse = () => Promise.resolve({ ok: false, error: { code: "STORAGE_FULL" } } as const);

/** Refuses to write places, and nothing else, for as long as `isFull` says so. */
const withFullDisk =
  (isFull: () => boolean) =>
  ({ change }: StoragePort): Partial<StoragePort> => ({
    change: (kind, id, next) =>
      kind.name === PLACE.name && isFull() ? refuse() : change(kind, id, next),
  });

/** Can read everything but the records of one kind. */
const withoutReading =
  ({ name }: { readonly name: string }) =>
  ({ read }: StoragePort): Partial<StoragePort> => ({
    read: (kind, id) =>
      kind.name === name
        ? Promise.resolve({ ok: false, error: { code: "STORAGE_BLOCKED" } })
        : read(kind, id),
  });

/** Writes the mark of a book only after a moment, so that whoever does not wait for it is ahead of it. */
const withSlowMarks = ({ change }: StoragePort): Partial<StoragePort> => ({
  change: async (kind, id, next) => {
    if (kind.name === UNSHOWN_BOOK.name) await new Promise((resolve) => setTimeout(resolve, 5));
    return change(kind, id, next);
  },
});

/** Finds a place that nobody can read, until something else is written. */
const withDamagedPlace = ({ read, change, remove }: StoragePort): Partial<StoragePort> => {
  const damaged = { ok: false, error: { code: "RECORD_DAMAGED" } } as const;
  let isDamaged = true;
  return {
    read: (kind, id) =>
      kind.name === PLACE.name && isDamaged ? Promise.resolve(damaged) : read(kind, id),
    change: (kind, id, next) =>
      kind.name === PLACE.name && isDamaged ? Promise.resolve(damaged) : change(kind, id, next),
    remove: (kind, id) => {
      isDamaged &&= kind.name !== PLACE.name;
      return remove(kind, id);
    },
  };
};

/** Begins to read the book, and collects what the screen shows. */
function begin({ context, bookId }: MadeUpWindow): { reading: Reading; views: ReadingView[] } {
  const views: ReadingView[] = [];
  const reading = startReading(context, {
    bookId,
    host: new EventTarget() as HTMLElement, // because the made-up pages draw nothing
    dress: PLAIN_DRESS,
    onView: (view) => views.push(view),
  });
  return { reading, views };
}

/** Begins to read, and waits until the book is open and a tap counts. */
async function beginAndWait(window: MadeUpWindow) {
  const begun = begin(window);
  await expect.poll(() => begun.views).toEqual([{ state: "open", failure: undefined }]);
  vi.advanceTimersByTime(LONGEST_PAUSE_MS);
  return begun;
}

const keptPlace = async ({ storage, bookId }: MadeUpWindow) =>
  valueOf(await storage.read(PLACE, bookId))?.locator;

describe("a tap", () => {
  it("turns the page, and the place is on the device before anybody hears of it", async () => {
    let keptBefore: unknown;
    const window = await startWindow();
    const { send } = window.context;
    const context = {
      ...window.context,
      send: ((name, payload) => {
        keptBefore = [...window.cells.keys()].some((key) => key.includes(PLACE.name));
        send(name, payload);
      }) as typeof send,
    };
    await beginAndWait({ ...window, context });
    pages.tap(0.8);
    await expect
      .poll(() => window.sent)
      .toEqual([{ name: "position.changed", payload: { editionId: window.bookId } }]);
    expect(keptBefore).toBe(true);
    expect(await keptPlace(window)).toEqual(pageStart(1));
  });

  it("goes back at the left and does nothing in the middle", async () => {
    const window = await startWindow();
    await window.storage.change(PLACE, window.bookId, () => ({
      locator: pageStart(5),
      movedAt: 1,
    }));
    await beginAndWait(window);
    pages.tap(0.5);
    pages.tap(0.1);
    await expect.poll(() => keptPlace(window)).toEqual(pageStart(4));
    expect(window.sent).toHaveLength(1);
  });

  it("does nothing while it can be the second half of a double tap on the cover", async () => {
    const window = await startWindow();
    const openedAt = performance.now();
    const { views } = begin(window);
    await expect.poll(() => views).toHaveLength(1);
    const passed = performance.now() - openedAt; // `poll` moves the played clock on while it waits
    expect(passed).toBeLessThan(LONGEST_PAUSE_MS);
    vi.advanceTimersByTime(LONGEST_PAUSE_MS - 1 - passed);
    pages.tap(0.8);
    expect(pages.turns).toEqual([]);
    vi.advanceTimersByTime(1);
    pages.tap(0.8);
    expect(pages.turns).toEqual(["forward"]);
  });

  it("that leads to a damaged chapter says so, and the next good one takes the note away", async () => {
    const { views } = await beginAndWait(await startWindow());
    pages.failNext = true;
    pages.tap(0.8);
    await expect
      .poll(() => views.at(-1))
      .toMatchObject({ failure: { code: "READER_FILE_DAMAGED" } });
    pages.tap(0.8);
    await expect.poll(() => views.at(-1)).toEqual({ state: "open", failure: undefined });
  });
});

describe("a turn that fails because of a mistake of ours", () => {
  it("is told to the reader and written down", async () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    const { views } = await beginAndWait(await startWindow());
    pages.breakNext = true;
    pages.tap(0.8);
    await expect.poll(() => views.at(-1)).toMatchObject({ failure: { code: "PART_NOT_SHOWN" } });
    expect(report).toHaveBeenCalledWith(expect.stringContaining("did not turn"), MISTAKE);
  });
});

describe("the place", () => {
  it("is not kept while nobody has turned a page", async () => {
    const window = await startWindow();
    const { reading } = await beginAndWait(window);
    reading.hide();
    reading.close();
    expect(await keptPlace(window)).toBeUndefined();
    expect(window.sent).toEqual([]);
  });

  it("is where the next window opens the book", async () => {
    const window = await startWindow();
    await beginAndWait(window);
    const turnedAt = Date.now();
    pages.tap(0.8);
    await expect.poll(() => keptPlace(window)).toEqual(pageStart(1));
    // The shelf puts the book on top by this time.
    const place = valueOf(await window.storage.read(PLACE, window.bookId));
    expect(place?.movedAt).toBeGreaterThanOrEqual(turnedAt);
    pages = createPages(); // the app is killed and started again
    await beginAndWait(await startWindow({ cells: window.cells }));
    pages.tap(0.8);
    await expect.poll(() => keptPlace(window)).toEqual(pageStart(2));
  });

  it("that is damaged does not keep the book closed, and makes room for the next one", async () => {
    const window = await startWindow({ disturb: withDamagedPlace });
    await beginAndWait(window);
    pages.tap(0.8);
    await expect.poll(() => keptPlace(window)).toEqual(pageStart(1));
  });

  it.each([
    ["is hidden", "hide"],
    ["is in front again", "show"],
  ] as const)("that cannot be kept is told, and tried again when the page %s", async (_, move) => {
    let isFull = true;
    const window = await startWindow({ disturb: withFullDisk(() => isFull) });
    const { reading, views } = await beginAndWait(window);
    pages.tap(0.8);
    await expect.poll(() => views.at(-1)).toMatchObject({ failure: { code: "STORAGE_FULL" } });
    expect(window.sent).toEqual([]);
    isFull = false;
    reading[move]();
    await expect.poll(() => keptPlace(window)).toEqual(pageStart(1));
    expect(views.at(-1)).toEqual({ state: "open", failure: undefined });
  });

  it("that cannot be kept gets its last try when the book is closed", async () => {
    let isFull = true;
    const window = await startWindow({ disturb: withFullDisk(() => isFull) });
    const { reading, views } = await beginAndWait(window);
    pages.tap(0.8);
    await expect.poll(() => views.at(-1)).toMatchObject({ failure: { code: "STORAGE_FULL" } });
    isFull = false;
    reading.close();
    await expect.poll(() => keptPlace(window)).toEqual(pageStart(1));
  });
});

describe("a book that does not open", () => {
  it.each([
    ["its engine is off", "FORMAT_OFF", { isEngineOff: true }],
    // Else the first turn would write the second page over the place.
    ["its place is out of reach", "STORAGE_BLOCKED", { disturb: withoutReading(PLACE) }],
    ["its edition is out of reach", "STORAGE_BLOCKED", { disturb: withoutReading(EDITION) }],
  ])("says why when %s", async (_, code, options) => {
    const { views } = begin(await startWindow(options));
    await expect.poll(() => views).toMatchObject([{ state: "failed", failure: { code } }]);
  });

  it("says that its file is gone", async () => {
    const window = await startWindow();
    await window.files.remove(window.bookId);
    const { views } = begin(window);
    await expect.poll(() => views).toMatchObject([{ failure: { code: "FILE_NOT_READ" } }]);
  });

  it("lets its file go, and leaves no mark", async () => {
    pages.failNext = true;
    const window = await startWindow();
    const { views } = begin(window);
    await expect.poll(() => views).toMatchObject([{ failure: { code: "READER_FILE_DAMAGED" } }]);
    expect(window.closedFiles()).toBe(1);
    await expect
      .poll(async () => valueOf(await window.storage.list(UNSHOWN_BOOK)).records)
      .toEqual([]);
  });

  it("says that something went wrong when the mistake is ours, and writes down which", async () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    pages = { ...pages, openPages: () => Promise.reject(MISTAKE) };
    const window = await startWindow();
    const { views } = begin(window);
    await expect.poll(() => views).toMatchObject([{ failure: { code: "PART_NOT_SHOWN" } }]);
    expect(report).toHaveBeenCalledWith(expect.stringContaining("did not open"), MISTAKE);
    expect(window.closedFiles()).toBe(1); // or every other try would open it once more
  });
});

describe("the mark", () => {
  it("stands before the book is laid out, and goes once its first page is there", async () => {
    const window = await startWindow({ disturb: withSlowMarks });
    const marks = () =>
      [...window.cells.keys()].filter((key) => key.includes(UNSHOWN_BOOK.name)).length;
    let marksAtOpening: number | undefined;
    const { openPages } = pages;
    pages = {
      ...pages,
      openPages: (options) => {
        marksAtOpening = marks(); // at once, because from here on the book can end the app
        return openPages(options);
      },
    };
    begin(window);
    await expect.poll(() => marksAtOpening).toBe(1);
    await expect.poll(marks).toBe(0);
  });
});

describe("closing", () => {
  it("lets the pages and the file go", async () => {
    const window = await startWindow();
    let filesClosedBefore: number | undefined;
    pages = createPages(() => {
      filesClosedBefore = window.closedFiles();
    });
    const { reading } = await beginAndWait(window);
    reading.close();
    expect([pages.isClosed(), window.closedFiles()]).toEqual([true, 1]);
    expect(filesClosedBefore).toBe(0); // the pages read from the file until they are closed
  });

  it("does the same while the book is still opening, and nothing more is shown", async () => {
    const window = await startWindow();
    const { reading, views } = begin(window);
    reading.close();
    await expect.poll(() => [pages.isClosed(), window.closedFiles()]).toEqual([true, 1]);
    expect(views).toEqual([]);
  });

  it("shows nothing more of a turn that fails, and of an opening that breaks", async () => {
    const report = vi.spyOn(console, "error").mockReturnValue(undefined);
    const turning = await beginAndWait(await startWindow());
    pages.failNext = true;
    pages.tap(0.8);
    turning.reading.close();

    pages = { ...createPages(), openPages: () => Promise.reject(MISTAKE) };
    const opening = begin(await startWindow());
    opening.reading.close();
    await expect.poll(() => report).toHaveBeenCalledOnce(); // so both have ended by now
    expect([turning.views, opening.views]).toEqual([[{ state: "open", failure: undefined }], []]);
  });

  it("does not speak of a place that it could not keep", async () => {
    const { reading, views } = await beginAndWait(
      await startWindow({ disturb: withFullDisk(() => true) }),
    );
    pages.tap(0.8);
    await expect.poll(() => views).toHaveLength(2);
    reading.close();
    await new Promise((resolve) => setTimeout(resolve)); // the last try has been refused by then
    expect(views).toHaveLength(2);
  });
});
