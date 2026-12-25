import type { Outline } from "@app/core/contracts";
import { placeAt } from "@app/core/notes/kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { showOpenBook } from "../../shell/reading/index.ts";
import { followBook, searchOf } from "./open-searches.ts";

const OUTLINE: Outline = { countingRule: 1, chapters: [{ characters: 3, words: 1 }], contents: [] };

function openBook(outline: Outline | undefined): void {
  showOpenBook("walden", {
    bookId: "walden",
    editionId: "walden",
    outline,
    shown: { place: placeAt(0, 0), isEnd: false },
    seenMarks: [],
    touched: undefined,
    wordsPerMinute: 200,
    goTo: vi.fn(),
    mark: vi.fn(),
    readText: () =>
      Promise.resolve({ ok: true, value: { text: "Sea", lines: [0], language: "en" } }),
    putDown: vi.fn(),
  });
}

afterEach(() => {
  showOpenBook("walden", undefined);
});

describe("the search of the open book", () => {
  it("is not there without a book, and before its text has been counted", () => {
    expect(searchOf(undefined)).toBeUndefined();
    expect(searchOf("walden")).toBeUndefined();
    openBook(undefined);
    expect(searchOf("walden")).toBeUndefined();
  });

  it("stays as it was until the book closes, and then begins empty", async () => {
    openBook(OUTLINE);
    const end = followBook("walden", undefined as never); // because it needs no context
    const search = searchOf("walden");
    const hear = vi.fn();
    search?.subscribe(hear);
    search?.type("sea");
    await vi.waitFor(() => {
      expect(searchOf("walden")?.current().found).toHaveLength(1);
    });
    expect(hear).toHaveBeenCalled();
    end();
    expect(searchOf("walden")?.current().typed).toBe("");
    followBook("walden", undefined as never)(); // because it needs no context
  });
});
