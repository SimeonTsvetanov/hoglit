// What a screen hears of an import: an answer for each file, how far it is, and how to stop it.
import type { GivenFile } from "@app/platform/files";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type ImportProgress, importBooks } from "./index.ts";
import { createDevice, startOn } from "./test/made-up-app.ts";
import { giveTale, giveText } from "./test/made-up-tales.ts";

const SEA = giveTale("sea.tale", { title: "The sea" });
const LAND = giveTale("land.tale", { title: "The land" });
const LETTER = giveText("letter.txt", "Dear reader");

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

describe("importBooks", () => {
  it("answers for each file in its order: added, already there with its book, or refused with a code", async () => {
    const { context, look } = startOn(createDevice());
    const sameBytes = giveTale("a copy of sea.tale", { title: "The sea" });
    const answers = await importBooks(context, [SEA, LETTER, sameBytes, LAND]);
    const { books } = await look();
    const idOf = (title: string) => books.find((book) => book.title === title)?.id;
    expect(answers).toEqual([
      { name: "sea.tale", outcome: "added", bookId: idOf("The sea") },
      { name: "letter.txt", outcome: "refused", error: { code: "FORMAT_UNKNOWN" } },
      { name: "a copy of sea.tale", outcome: "alreadyThere", bookId: idOf("The sea") },
      { name: "land.tale", outcome: "added", bookId: idOf("The land") },
    ]);
    expect(books).toHaveLength(2);
  });

  it("makes one book of recordings that belong together, with one answer that says how many they were", async () => {
    const { context, look } = startOn(createDevice());
    const first = giveText("Song 1.song", "SONG one");
    const second = giveText("Song 2.song", "SONG two");
    const settled: (readonly GivenFile[])[] = [];
    const answers = await importBooks(context, [SEA, first, LETTER, second], {
      onSettled: (files) => settled.push(files),
    });
    expect(settled).toEqual([[SEA], [first, second], [LETTER]]);
    const { books, editions } = await look();
    const song = books.find(({ title }) => title === "Song");
    expect(answers).toMatchObject([
      { name: "sea.tale", outcome: "added" },
      { name: "Song", outcome: "added", bookId: song?.id, fileCount: 2 },
      { name: "letter.txt", outcome: "refused" },
    ]);
    expect(editions.find(({ id }) => id === song?.id)).toMatchObject({
      medium: "audio",
      format: "song",
      recording: { seconds: 60 },
    });
  });

  it("tells which file is next, which of how many it is, and takes one after another", async () => {
    const { context, calls } = startOn(createDevice());
    const heard: (ImportProgress & { readonly callsBefore: number })[] = [];
    await importBooks(context, [SEA, LETTER], {
      onProgress: (progress) => heard.push({ ...progress, callsBefore: calls.length }),
    });
    expect(heard).toEqual([
      { name: "sea.tale", number: 1, count: 2, callsBefore: 2 },
      { name: "letter.txt", number: 2, count: 2, callsBefore: 9 },
    ]);
  });

  it("stops after the file that is under way, which is still brought in whole", async () => {
    const { context, look } = startOn(createDevice());
    const stop = new AbortController();
    const answers = await importBooks(context, [SEA, LAND], {
      onProgress: () => {
        stop.abort();
      },
      signal: stop.signal,
    });
    expect(answers).toEqual([expect.objectContaining({ name: "sea.tale", outcome: "added" })]);
    expect(await look()).toMatchObject({ books: [{ title: "The sea" }], arrivals: [] });
  });

  it("takes no file when it is stopped before it begins", async () => {
    const { context, calls } = startOn(createDevice());
    expect(await importBooks(context, [SEA], { signal: AbortSignal.abort() })).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("lets a second import wait for the first one", async () => {
    const { context } = startOn(createDevice());
    const heard: string[] = [];
    const onProgress = ({ name }: ImportProgress) => heard.push(name);
    const first = importBooks(context, [SEA], { onProgress }).then(() => heard.push("first done"));
    const again = giveTale("again.tale", { title: "The sea" });
    const second = importBooks(context, [again, LAND], { onProgress });
    expect(await second).toMatchObject([{ outcome: "alreadyThere" }, { outcome: "added" }]);
    await first;
    expect(heard).toEqual(["sea.tale", "first done", "again.tale", "land.tale"]);
  });

  it("refuses a file on which we make a mistake, and goes on with the next one", async () => {
    const written = vi.spyOn(console, "error").mockReturnValue();
    const { context } = startOn(createDevice());
    const broken = { ...SEA, read: () => Promise.reject(new Error("A file never rejects.")) };
    expect(await importBooks(context, [broken, LAND])).toMatchObject([
      { outcome: "refused", error: { code: "READER_FILE_DAMAGED" } },
      { outcome: "added" },
    ]);
    expect(written).toHaveBeenCalledOnce();
    written.mockRestore();
  });

  it("does nothing for no files", async () => {
    const { context, calls } = startOn(createDevice());
    expect(await importBooks(context, [])).toEqual([]);
    expect(calls).toEqual([]);
  });
});
