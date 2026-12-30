// What an import leaves behind: of a new book and of one that the shelf knows. What it leaves of a file that is refused:
// refusals.test.ts; after a failure: order-of-writing.test.ts; after a crash: left-arrivals.test.ts.
import type { ModuleContext } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { EDITION } from "@app/core/library";
import { fileOfBlob, storagePort, storedFilesPort } from "@app/platform/storage";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { importBooks } from "./index.ts";
import { createDevice, startOn, type Watch } from "./test/made-up-app.ts";
import { fingerprintOf, giveTale, giveText, outlineOf } from "./test/made-up-tales.ts";
import { createQuietDevice, known, PICTURE, SEA, takeOffShelf } from "./test/the-sea.ts";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

describe("a new book", () => {
  it("keeps the original under its fingerprint, the cover, and a record for each thing", async () => {
    vi.setSystemTime(1_797_753_600_000);
    const { context, look, countClosed } = startOn(createDevice());
    const [answer] = await importBooks(context, [SEA]);
    vi.useRealTimers();
    const fingerprint = await fingerprintOf(SEA);
    const cover = await fingerprintOf(giveText("", PICTURE));
    expect(answer).toEqual({ name: "sea.tale", outcome: "added", bookId: fingerprint });
    expect(await look()).toMatchObject({
      books: [
        {
          id: fingerprint,
          title: "The sea",
          authors: ["Somebody"],
          addedAt: 1_797_753_600_000,
          isOnShelf: true,
          isFinished: false,
        },
      ],
      editions: [
        {
          id: fingerprint,
          bookId: fingerprint,
          medium: "text",
          format: "tale",
          cover: { fingerprint: cover, mediaType: "image/gif" },
          outline: outlineOf(12),
        },
      ],
      files: [{ id: fingerprint, bytes: SEA.size }],
      arrivals: [],
      bytes: [fingerprint, cover],
    });
    expect(countClosed()).toBe(1);
  });

  it("is called what somebody knows better than its file", async () => {
    const { context, look } = startOn(createDevice());
    await importBooks(context, [SEA], { called: { title: "Морето", language: "bg" } });
    const { books } = await look();
    expect(books).toMatchObject([{ title: "Морето", authors: ["Somebody"], language: "bg" }]);
  });

  it("reaches those who hear `book.added` with everything in its place", async () => {
    const { context, look } = startOn(createDevice());
    const seen: unknown[] = [];
    const send: ModuleContext["send"] = (name, payload) => {
      seen.push([name, payload, look()]);
    };
    await importBooks({ ...context, send }, [SEA]);
    const id = await fingerprintOf(SEA);
    const [[name, payload, held] = []] = seen as [string, unknown, ReturnType<typeof look>][];
    expect([name, payload]).toEqual(["book.added", { bookId: id }]);
    expect(await held).toMatchObject({ books: [{ id }], editions: [{ id }], files: [{ id }] });
  });

  it.each([
    ["no cover", undefined],
    ["a cover that cannot be loaded", "damaged"],
    ["a cover without a byte", { picture: "", mediaType: "image/png" }],
    ["a cover that is no picture", { picture: "x", mediaType: "image/png" }],
    ["a drawing as its cover", { picture: "<svg/>", mediaType: "image/svg+xml" }],
    ["a cover of 127 million points", { picture: "GIF89a,,,,", mediaType: "image/gif" }],
  ] as const)("is added without a cover when it has %s", async (_what, cover) => {
    const { context, look } = startOn(createDevice());
    const file = giveTale("sea.tale", cover === undefined ? {} : { cover });
    expect(await importBooks(context, [file])).toMatchObject([{ outcome: "added" }]);
    const { editions, books, bytes } = await look();
    expect(editions[0]?.cover).toBeUndefined();
    expect(books[0]?.title).toBe("sea");
    expect(bytes).toHaveLength(1);
  });

  it("is added without a count when its text cannot be counted", async () => {
    const { context, look } = startOn(createDevice());
    const file = giveTale("sea.tale", {});
    expect(await importBooks(context, [file])).toMatchObject([{ outcome: "added" }]);
    expect((await look()).editions[0]?.outline).toBeUndefined();
  });

  it("is refused and closed when its engine makes a mistake", async () => {
    const { context, countClosed } = startOn(createDevice());
    const file = giveTale("sea.tale", { cover: "mistake" });
    const written = vi.spyOn(console, "error").mockReturnValue();
    expect(await importBooks(context, [file, giveTale("land.tale", {})])).toMatchObject([
      { outcome: "refused", error: { code: "READER_FILE_DAMAGED" } },
      { outcome: "added" },
    ]);
    expect(written).toHaveBeenCalledOnce();
    written.mockRestore();
    expect(countClosed()).toBe(2);
  });

  it("can come from a file without a name", async () => {
    const { context } = startOn(createDevice());
    const file = giveTale("", { title: "The sea" });
    expect(await importBooks(context, [file])).toMatchObject([{ outcome: "added" }]);
  });
});

describe("a book that the shelf knows", () => {
  it("stays as it is when it stands there, and nobody hears of a new one", async () => {
    const { context, calls, look } = startOn(createQuietDevice());
    await importBooks(context, [SEA]);
    const before = await look();
    await importBooks(context, [SEA]);
    expect(await look()).toEqual(before);
    expect(calls.filter((call) => call === "send book.added")).toHaveLength(1);
  });

  it("is found without a look through all other books, so a folder of 500 known ones takes no longer each", async () => {
    const lists: string[] = [];
    const watch: Watch = (call, run) => {
      if (call.startsWith("list ")) lists.push(call);
      return run();
    };
    const { context } = startOn(createQuietDevice(), watch);
    await importBooks(context, [SEA]);
    await importBooks(context, [SEA]);
    expect(lists).toEqual([]);
  });

  it("keeps the counted chapters and the cover it has, and the cover of the file is not left on the device", async () => {
    const { context, look } = startOn(createQuietDevice());
    await importBooks(context, [SEA]);
    const id = await fingerprintOf(SEA);
    const other = await context
      .bodyOf(storedFilesPort)
      .keep(fileOfBlob(new Blob(["a hand-drawn sea"])));
    const cover = { fingerprint: valueOf(other).fingerprint, mediaType: "image/png" };
    const outline = { countingRule: 1, chapters: [{ characters: 5, words: 1 }], contents: [] };
    await context.bodyOf(storagePort).change(EDITION, id, (before) => ({
      ...known(before),
      ...{ cover, outline },
    }));
    await context.bodyOf(storedFilesPort).remove(await fingerprintOf(giveText("", "waves")));
    const before = await look();
    expect(await importBooks(context, [SEA])).toMatchObject([{ outcome: "alreadyThere" }]);
    expect(await look()).toEqual(before);
    expect(before.editions).toMatchObject([{ cover, outline }]);
  });

  it("gets the count that it misses", async () => {
    const { context, look } = startOn(createQuietDevice());
    await importBooks(context, [SEA]);
    const id = await fingerprintOf(SEA);
    await context
      .bodyOf(storagePort)
      .change(EDITION, id, (before) => ({ ...known(before), outline: undefined }));
    expect(await importBooks(context, [SEA])).toMatchObject([{ outcome: "alreadyThere" }]);
    expect((await look()).editions).toMatchObject([{ outline: outlineOf(12) }]);
  });

  it("comes back whole and with a new day when it was taken off, and keeps what is known of it", async () => {
    vi.setSystemTime(1_000);
    const app = startOn(createQuietDevice());
    const id = await fingerprintOf(SEA);
    await importBooks(app.context, [SEA]);
    const { editions, files, bytes } = await app.look();
    await takeOffShelf(app, id);
    expect(await app.look()).toMatchObject({ files: [], bytes: [] });
    vi.setSystemTime(2_000);
    expect(await importBooks(app.context, [SEA])).toMatchObject([{ outcome: "added", bookId: id }]);
    vi.useRealTimers();
    const back = { title: "The corrected sea", isFinished: true, isOnShelf: true, addedAt: 2_000 };
    expect(await app.look()).toMatchObject({ books: [{ id, ...back }], editions, files, bytes });
    expect(app.calls.filter((call) => call === "send book.added")).toHaveLength(2);
  });

  it("keeps the book and the cover that its edition names, when the file gives no cover", async () => {
    const { context, look } = startOn(createDevice());
    const file = giveTale("land.tale", { title: "The land" });
    const id = await fingerprintOf(file);
    const cover = { fingerprint: "c", mediaType: "image/png" };
    // As after wave 2: the text of a book that began with a recording.
    const edition = { bookId: "recording", medium: "text", format: "tale", cover } as const;
    await context.bodyOf(storagePort).change(EDITION, id, () => edition);
    expect(await importBooks(context, [file])).toMatchObject([{ bookId: "recording" }]);
    expect(await look()).toMatchObject({
      books: [{ id: "recording" }],
      editions: [{ id, bookId: "recording", cover }],
    });
  });
});
