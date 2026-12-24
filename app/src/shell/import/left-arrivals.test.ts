// The start after an app that ended in the middle of an import: what it finishes, removes and names. What has to wait for a
// later start: waiting-arrivals.test.ts.
import { INTERNAL_ID } from "@app/core/contracts";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ARRIVAL, importBooks } from "./index.ts";
import { endDuring, notArrived, startAgain } from "./test/ended-app.ts";
import { type Device, endAppsOn, startOn } from "./test/made-up-app.ts";
import { fingerprintOf, giveTale, giveText } from "./test/made-up-tales.ts";
import { createQuietDevice, SEA, takeOffShelf } from "./test/the-sea.ts";

const LAND = giveTale("land.tale", { title: "The land" });

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

const added = (calls: readonly string[]) => calls.filter((call) => call === "send book.added");

describe("an app that ended in the middle of an import", () => {
  it("before its bytes were kept, says what did not arrive and leaves nothing of it", async () => {
    const device = await endDuring(1);
    device.disk.files.set(`${INTERNAL_ID}/unfinished/half`, new Blob(["TALE"]));
    const { told, calls, look } = await startAgain(device);
    expect(told).toEqual([notArrived("sea.tale")]);
    expect(added(calls)).toEqual([]);
    expect(await look()).toMatchObject({ books: [], editions: [], files: [], arrivals: [] });
    expect(device.disk.files.size).toBe(0);
  });

  it.each([2, 3, 4, 5, 6, 7])("after call %i, finishes the book and is silent", async (passing) => {
    const device = await endDuring(passing);
    const { told, calls, look } = await startAgain(device);
    const id = await fingerprintOf(SEA);
    expect(told).toEqual([]);
    // After call 7 all of it was there, and the event went out before the app ended.
    expect(added(calls)).toHaveLength(passing < 7 ? 1 : 0);
    const held = await look();
    expect(held).toMatchObject({
      books: [{ id, title: "The sea", isOnShelf: true }],
      editions: [{ id, bookId: id, format: "tale" }],
      files: [{ id, bytes: SEA.size }],
      arrivals: [],
    });
    expect(held.bytes.toSorted()).toEqual([id, held.editions[0]?.cover?.fingerprint].toSorted());
  });

  it.each([1, 4, 7])(
    "after call %i, has nothing more to do at the start after that",
    async (passing) => {
      const device = await endDuring(passing);
      await startAgain(device);
      const { told, calls } = await startAgain(endAppsOn(device));
      expect(told).toEqual([]);
      expect(calls).toEqual([]);
    },
  );

  it("names the files that were not begun too, and keeps the ones that were called added", async () => {
    const files = [LAND, SEA, giveTale("sky.tale", { title: "The sky" })];
    // Three arrivals, then the six calls of a book without a cover. The next one would keep the bytes of the second file.
    const { told, look } = await startAgain(await endDuring(9, { files }));
    expect(told).toEqual([notArrived("sea.tale", "sky.tale")]);
    expect(await look()).toMatchObject({ books: [{ title: "The land" }], arrivals: [] });
  });

  it("names a file that was refused before that too, because the reader had no answer yet", async () => {
    const files = [giveText("letter.txt", "Dear reader"), SEA, LAND];
    // Three arrivals, and the first one once more, because its file is refused.
    const { told, look } = await startAgain(await endDuring(4, { files }));
    expect(told).toEqual([notArrived("letter.txt", "sea.tale", "land.tale")]);
    expect(await look()).toMatchObject({ books: [], arrivals: [] });
  });

  it("calls a book without a title after its file, as the import would have", async () => {
    const files = [giveTale("walden.tale", {})];
    const { look } = await startAgain(await endDuring(3, { files }));
    expect((await look()).books).toMatchObject([{ title: "walden" }]);
  });

  it("leaves the books that were there before as they were", async () => {
    const device = createQuietDevice();
    await importBooks(startOn(device).context, [LAND, SEA]);
    const before = await startOn(device).look();
    // The very same file again, cut off before its bytes were compared.
    const { told, look } = await startAgain(await endDuring(1, { on: device }));
    expect(told).toEqual([notArrived("sea.tale")]);
    expect(await look()).toEqual(before);
  });

  it("looks through the storage as often for many files as for two", async () => {
    const countLooks = async (count: number): Promise<number> => {
      const files = Array.from({ length: count }, () => SEA);
      const lists: string[] = [];
      await startAgain(await endDuring(count, { files }), {
        watch: (call, run) => {
          if (call.startsWith("list ")) lists.push(call);
          return run();
        },
      });
      return lists.length;
    };
    expect(await countLooks(20)).toBe(await countLooks(2));
  });
});

describe("bytes that were kept before their fingerprint was noted", () => {
  /** Turns the order of the arrivals round: a browser lists them by their ids, which are random. */
  function reverseCells({ cells }: Device): void {
    const reversed = [...cells].toReversed();
    cells.clear();
    for (const [key, text] of reversed) cells.set(key, text);
  }

  const sameSize = ["1", "2", "3"].map((title) => giveTale(`${title}.tale`, { title }));

  it("belong to the first of several files of one size", async () => {
    // Three arrivals, then the bytes of the first file.
    const device = await endDuring(4, { files: sameSize });
    reverseCells(device);
    const { told, look } = await startAgain(device);
    expect((await look()).books).toMatchObject([{ title: "1" }]);
    expect(told).toEqual([notArrived("2.tale", "3.tale")]);
  });

  it("do not belong to a file of that size that was refused before", async () => {
    const refused = giveText("letter.txt", "x".repeat(sameSize[0]?.size ?? 0));
    // Four arrivals, one of them once more, then the bytes of the second file.
    const device = await endDuring(6, { files: [refused, ...sameSize] });
    const { told, look } = await startAgain(device);
    expect((await look()).books).toMatchObject([{ title: "1" }]);
    expect(told).toEqual([notArrived("letter.txt", "2.tale", "3.tale")]);
  });

  it("are not the book when they have another size", async () => {
    const device = await endDuring(1);
    await startOn(device).context.bodyOf(storedFilesPort).keep(LAND);
    const { told, look } = await startAgain(device);
    expect(told).toEqual([notArrived("sea.tale")]);
    expect(await look()).toMatchObject({ books: [], bytes: [] });
  });

  it("are not the book when no engine knows them", async () => {
    const device = await endDuring(1);
    // Such as a cover that could not be removed when its import failed.
    const picture = giveText("picture", "x".repeat(SEA.size));
    await startOn(device).context.bodyOf(storedFilesPort).keep(picture);
    const { told, look } = await startAgain(device);
    expect(told).toEqual([notArrived("sea.tale")]);
    expect(await look()).toMatchObject({ books: [], bytes: [] });
  });
});

describe("a book that cannot be finished any more", () => {
  /** Ends an import after its book was written, and takes the bytes away, as nothing should. */
  async function loseBytes(on = createQuietDevice()): Promise<Device> {
    const device = await endDuring(6, { on });
    device.disk.files.clear();
    return device;
  }

  it("is named and does not stand on the shelf without its file", async () => {
    const { told, look } = await startAgain(await loseBytes());
    expect(told).toEqual([notArrived("sea.tale")]);
    expect(await look()).toMatchObject({ books: [{ isOnShelf: false }], arrivals: [] });
  });

  it("is named once and not at every start when its record is damaged", async () => {
    const device = await loseBytes();
    device.cells.set(`${INTERNAL_ID}:${BOOK.name}:${await fingerprintOf(SEA)}`, "{");
    expect((await startAgain(device)).told).toEqual([notArrived("sea.tale")]);
    expect((await startAgain(endAppsOn(device))).told).toEqual([]);
  });

  it("because its engine refuses it now, is named too, and its bytes are gone", async () => {
    const error = { code: "READER_FILE_DAMAGED" } as const;
    const { told, look } = await startAgain(await endDuring(3), {
      prepare: ({ context }) =>
        vi.spyOn(context, "openerOf").mockResolvedValue({ ok: false, error }),
    });
    expect(told).toEqual([notArrived("sea.tale")]);
    expect(await look()).toMatchObject({ books: [], arrivals: [], bytes: [] });
  });

  it("keeps what was known of it before this import", async () => {
    const device = createQuietDevice();
    const app = startOn(device);
    await importBooks(app.context, [SEA]);
    await takeOffShelf(app, await fingerprintOf(SEA));
    const { look } = await startAgain(await loseBytes(device));
    expect((await look()).books).toMatchObject([{ title: "The corrected sea", isOnShelf: false }]);
  });

  it("stays on the shelf when another edition of it is whole", async () => {
    const device = await loseBytes();
    const { context } = startOn(device);
    const storage = context.bodyOf(storagePort);
    const recording = { bookId: await fingerprintOf(SEA), medium: "audio", format: "mp3" } as const;
    await storage.change(EDITION, "recording", () => recording);
    await storage.change(FILE, "recording", () => ({ bytes: 1 }));
    expect((await (await startAgain(device)).look()).books).toMatchObject([{ isOnShelf: true }]);
  });
});

describe("a record of an arrival that cannot be read", () => {
  const cellOf = (id: string) => `${INTERNAL_ID}:${ARRIVAL.name}:${id}`;

  it("is removed when it is damaged, and told without a name", async () => {
    const device = createQuietDevice();
    device.cells.set(cellOf("a"), "{");
    const { told, look } = await startAgain(device);
    expect(told).toEqual([notArrived("")]);
    expect((await look()).arrivals).toEqual([]);
  });

  it("does not keep a book from being finished when it is damaged", async () => {
    const device = await endDuring(2);
    device.cells.set(cellOf("a"), "{");
    const { told, look } = await startAgain(device);
    expect(told).toEqual([notArrived("")]);
    expect(await look()).toMatchObject({ books: [{ title: "The sea" }], arrivals: [] });
  });

  it("stays when a newer app has written it, and so do all files, because it may name one", async () => {
    const device = await endDuring(2);
    const newer = JSON.stringify({ id: "b", version: 999 });
    device.cells.set(cellOf("b"), newer);
    const { told } = await startAgain(device);
    expect(told).toEqual([notArrived("sea.tale")]);
    expect([...device.cells]).toEqual([[cellOf("b"), newer]]);
    expect(device.disk.files.size).toBe(1);
  });
});
