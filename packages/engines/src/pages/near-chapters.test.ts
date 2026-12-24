import type { ChapterDocument, Publication, Result } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { createNearChapters, findPieceBeside, isLastPiece } from "./near-chapters.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

const createPiece = (): ReadyPiece => ({
  text: "",
  language: "en",
  findSentenceStart: (offset) => offset,
  fill: () => [],
  inks: [],
});
/** Chapters of 2, 1 and 3 pieces. */
const PIECES = [2, 1, 3].map((count) => Array.from({ length: count }, createPiece));

/** Creates a store over a made-up book, and tells which chapters were read. */
function createStore(own: Partial<Pick<Publication, "loadChapter">> = {}) {
  const read: number[] = [];
  const book = {
    language: "en",
    chapterCount: PIECES.length,
    loadChapter: (chapter: number): Promise<Result<ChapterDocument>> => {
      read.push(chapter);
      return Promise.resolve({ ok: true, value: { html: String(chapter), styles: [] } });
    },
    ...own,
  };
  const chapters = createNearChapters(book, ({ html }) => PIECES[Number(html)] ?? []);
  const at = (chapter: number, piece: number) => ({
    chapter,
    piece,
    pieces: PIECES[chapter] ?? [],
  });
  return { chapters, read, at };
}

describe("the chapters near the reader", () => {
  it("reads a chapter once, also when it is asked for while it is read ahead", async () => {
    const { chapters, read } = createStore();
    chapters.readAhead(1);
    await Promise.all([chapters.get(1), chapters.get(1)]);
    expect(read).toEqual([1]);
  });

  it("lets go of all but the neighbours", async () => {
    const { chapters, read } = createStore();
    await chapters.get(0);
    await chapters.get(1);
    chapters.keepAround(2);
    await chapters.get(1);
    await chapters.get(0);
    expect(read).toEqual([0, 1, 0]);
  });

  it("tries a chapter anew that could not be read", async () => {
    const failure = { ok: false, error: { code: "STORAGE_BLOCKED" } } as const;
    let count = 0;
    const { chapters } = createStore({
      loadChapter: () => {
        count += 1;
        return Promise.resolve(failure);
      },
    });
    expect(await chapters.get(0)).toBe(failure);
    expect(await chapters.get(0)).toBe(failure);
    expect(count).toBe(2);
  });

  it("reads nothing ahead behind the last chapter", () => {
    const { chapters, read } = createStore();
    chapters.readAhead(3);
    expect(read).toEqual([]);
  });

  it.each([
    { from: [0, 0], way: "forward", to: [0, 1] },
    { from: [0, 1], way: "forward", to: [1, 0] },
    { from: [2, 0], way: "back", to: [1, 0] },
    { from: [1, 0], way: "back", to: [0, 1] },
    { from: [2, 2], way: "forward", to: undefined },
    { from: [0, 0], way: "back", to: undefined },
  ] as const)("finds $to when it goes $way from $from", async ({ from, way, to }) => {
    const { chapters, at } = createStore();
    const beside = await findPieceBeside(at(from[0], from[1]), way, chapters);
    expect(beside).toEqual({ ok: true, value: to && at(to[0], to[1]) });
  });

  it("ends with the last piece of the last chapter", () => {
    const { chapters, at } = createStore();
    expect(isLastPiece(at(2, 2), chapters)).toBe(true);
    expect(isLastPiece(at(2, 1), chapters)).toBe(false);
    expect(isLastPiece(at(1, 0), chapters)).toBe(false);
  });
});
