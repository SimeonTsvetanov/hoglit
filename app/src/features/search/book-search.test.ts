import type { ChapterText, Result } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { type BookSearch, createBookSearch, type SearchView } from "./book-search.ts";

/** A search in a made-up book, with every view that it showed and every chapter that it read. */
interface Bench {
  readonly search: Omit<BookSearch, "subscribe">;
  readonly views: SearchView[];
  readonly read: number[];
}

/** Opens a book. A chapter that is `undefined` cannot be read. */
function open(chapters: readonly (string | undefined)[]): Bench {
  const views: SearchView[] = [];
  const read: number[] = [];
  const readText = (chapter: number): Promise<Result<ChapterText>> => {
    read.push(chapter);
    const text = chapters[chapter];
    return Promise.resolve(
      text === undefined
        ? { ok: false, error: { code: "FILE_NOT_READ" } }
        : { ok: true, value: { text, lines: [0], language: "en" } },
    );
  };
  const search = createBookSearch({ chapterCount: chapters.length, readText }, () => {
    views.push(search.current());
  });
  return { search, views, read };
}

const whenDone = ({ search }: Bench): Promise<void> =>
  vi.waitFor(() => {
    expect(search.current().state).toBe("done");
  });

const BOOK = ["The sea is grey.", "No water here.", "Sea, sea and sea."];

describe("createBookSearch", () => {
  it("finds every place, in the order of the book", async () => {
    const bench = open(BOOK);
    bench.search.type("sea");
    await whenDone(bench);
    expect(bench.search.current()).toEqual({
      typed: "sea",
      state: "done",
      unread: 0,
      found: [
        { chapter: 0, from: 4, to: 7 },
        { chapter: 2, from: 0, to: 3 },
        { chapter: 2, from: 5, to: 8 },
        { chapter: 2, from: 13, to: 16 },
      ],
    });
    expect(bench.search.textOf(2)?.text).toBe(BOOK[2]);
  });

  it("shows what it has while it still reads", async () => {
    const bench = open(BOOK);
    bench.search.type("sea");
    await whenDone(bench);
    expect(bench.views.map(({ state, found }) => [state, found.length])).toEqual([
      ["searching", 0],
      ["searching", 1],
      ["searching", 1],
      ["done", 4],
    ]);
  });

  it("reads each chapter once, and answers the next letter at once", async () => {
    const bench = open(BOOK);
    bench.search.type("se");
    await whenDone(bench);
    bench.search.type("sea i");
    expect(bench.search.current()).toMatchObject({ typed: "sea i", state: "done" });
    expect(bench.search.current().found).toHaveLength(1);
    expect(bench.read).toEqual([0, 1, 2]);
  });

  it("lets a later word win over one that is still searched", async () => {
    const bench = open(BOOK);
    bench.search.type("sea");
    bench.search.type("water");
    await whenDone(bench);
    expect(bench.search.current()).toMatchObject({
      typed: "water",
      found: [{ chapter: 1, from: 3, to: 8 }],
    });
  });

  it("stands still with too little to search for, and when it has ended", async () => {
    const bench = open(BOOK);
    bench.search.type("s");
    expect(bench.search.current()).toMatchObject({ typed: "s", state: "idle", found: [] });
    expect(bench.read).toEqual([]);
    bench.search.type("sea");
    bench.search.end();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(bench.read).toEqual([0]);
    expect(bench.search.current().state).toBe("searching");
  });

  it("goes on behind a chapter that cannot be read, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockReturnValue();
    const bench = open(["The sea.", undefined, "The sea."]);
    bench.search.type("sea");
    await whenDone(bench);
    expect(bench.search.current().found).toHaveLength(2);
    expect(bench.search.current().unread).toBe(1);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
