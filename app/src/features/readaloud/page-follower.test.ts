// The page under a voice: which of the two leads.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { madeUpBook } from "@app/app/reading/kit";
import type { ChapterText } from "@app/core/contracts";
import { type OpenBook, showOpenBook } from "../../shell/reading/index.ts";
import { PageFollower } from "./page-follower.ts";
import { marksOf, placeOf } from "./spoken-marks.ts";

const text: ChapterText = {
  text: `One. ${"Two is a much longer sentence. ".repeat(4)}`,
  lines: [],
  language: "en",
};
const said = { text, sentence: { chapter: 0, from: 5, to: 128, words: text.text.slice(5, 128) } };
const ids = marksOf(text, said.sentence).map(({ id }) => id);
const place = placeOf(text, said.sentence);

/** Opens a book whose page shows some of the marks, and others after each move. */
function open(...pages: (readonly string[])[]) {
  const follow = vi.fn<OpenBook["follow"]>((to) => {
    show({ seenMarks: pages.shift() ?? [], shown: { place: to, isEnd: false } });
    return Promise.resolve();
  });
  let book: OpenBook = madeUpBook({ seenMarks: pages.shift() ?? [], follow });
  const show = (change: Partial<OpenBook>): void => {
    book = { ...book, ...change };
    showOpenBook(book.bookId, book);
  };
  showOpenBook(book.bookId, book);
  const hears = { onReaderMoved: vi.fn(), onClosed: vi.fn() };
  return { follower: new PageFollower(book.bookId, hears), follow, show, hears };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { hidden: false });
});
afterEach(() => {
  showOpenBook("walden", undefined);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a page under a voice", () => {
  it("stays while the sentence begins on it", async () => {
    const { follower, follow } = open(ids);
    await follower.show(said, { msForAll: 1000 });
    await vi.runAllTimersAsync();
    expect(follow).not.toHaveBeenCalled();
  });

  it("is turned when the sentence begins on the next one, and the reader is not taken for it", async () => {
    const { follower, follow, hears } = open([], ids);
    await follower.show(said);
    expect(follow.mock.calls).toEqual([[place, "turn"]]);
    expect(hears.onReaderMoved).not.toHaveBeenCalled();
  });

  it("jumps when the next one does not have it either", async () => {
    const { follower, follow } = open([], [], ids);
    await follower.show(said);
    expect(follow.mock.calls.map(([, way]) => way)).toEqual(["turn", "jump"]);
  });

  it("is turned in the middle of a sentence, when the voice comes to its last words", async () => {
    const { follower, follow } = open(ids.slice(0, 3), ids.slice(3));
    await follower.show(said, { msForAll: 1000 });
    await vi.advanceTimersByTimeAsync(100);
    expect(follow).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(900);
    expect(follow).toHaveBeenCalledTimes(1);
  });

  it("stays when the voice falls silent before", async () => {
    const { follower, follow } = open(ids.slice(0, 3), ids.slice(3));
    await follower.show(said, { msForAll: 1000 });
    follower.rest();
    await vi.runAllTimersAsync();
    expect(follow).not.toHaveBeenCalled();
  });

  it("does not move while nobody sees it", async () => {
    vi.stubGlobal("document", { hidden: true });
    const { follower, follow } = open([], ids);
    await follower.show(said, { msForAll: 1000 });
    await vi.runAllTimersAsync();
    expect(follow).not.toHaveBeenCalled();
  });

  it("leads when the reader turns it, and says when the book is closed", () => {
    const { show, hears } = open(ids);
    show({ shown: { place, isEnd: false } });
    expect(hears.onReaderMoved).toHaveBeenCalledWith(place);
    showOpenBook("walden", undefined);
    expect(hears.onClosed).toHaveBeenCalled();
  });
});
