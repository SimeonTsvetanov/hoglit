// The file with all notes: whole, in order, and readable without the app (AC-34).
import type { Outline } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import { describe, expect, it } from "vitest";
import { madeUpNote, placeAt } from "@app/core/notes/kit";
import type { KnownBooks } from "../../shell/reading/index.ts";
import { groupNotes } from "./noted-books.ts";
import { type NotesToSave, saveNotes, writeFile } from "./save-notes.ts";
import { startApp } from "./test/made-up-app.ts";

const DAY = 86_400_000;
const OUTLINE: Outline = {
  countingRule: 1,
  chapters: [{ characters: 10_000, words: 2_000 }],
  contents: [
    { title: "The shore", depth: 0, chapter: 0, charactersBefore: 0 },
    { title: "The boat", depth: 0, chapter: 0, charactersBefore: 5_000 },
  ],
};
const BOOK: Book = {
  title: "Walden",
  authors: ["Henry David Thoreau"],
  addedAt: 1,
  isOnShelf: true,
  isFinished: false,
};
const KNOWN: KnownBooks = {
  books: new Map([["walden", BOOK]]),
  outlines: new Map([["walden", OUTLINE]]),
  recordings: new Map(),
  fixed: new Set(),
};
const TEXTS = {
  name: "Hoglit notes",
  bookmark: "Bookmark",
  page: "Page {page}",
  chapter: "Chapter {number}",
  noBook: "No longer here",
};

const toSave = (notes: Parameters<typeof groupNotes>[0]): NotesToSave => ({
  groups: groupNotes(notes, KNOWN),
  known: KNOWN,
  language: "en",
  texts: TEXTS,
});

/** A hundred notes, each with words of its own, put together out of order. */
const HUNDRED = Array.from({ length: 100 }, (_, number) =>
  madeUpNote({
    id: `n${String(number)}`,
    from: placeAt(0, number * 100),
    to: placeAt(0, number * 100 + 9),
    quote: `Quote ${String(number)}.`,
    text: number % 2 === 0 ? `Thought ${String(number)}.` : undefined,
    madeAt: number * DAY,
  }),
).toSorted((one, other) => one.id.localeCompare(other.id));

describe("the file with the notes", () => {
  it("has all of 100 notes in the order of the book, with their texts", () => {
    const file = writeFile(toSave(HUNDRED));
    const quotes = [...file.matchAll(/Quote (\d+)\./g)].map(([, number]) => Number(number));
    expect(quotes).toEqual(Array.from({ length: 100 }, (_, number) => number));
    expect([...file.matchAll(/Thought \d+\./g)]).toHaveLength(50);
    expect(file).toContain("Walden");
    expect(file).toContain("Henry David Thoreau");
  });

  it("says in which chapter a note stands, and when it was made", () => {
    const file = writeFile(toSave([madeUpNote({ from: placeAt(0, 6_000), madeAt: DAY })]));
    expect(file).toContain("The boat · January 2, 1970");
  });

  it("says the page of a bookmark in a comic", () => {
    const note = madeUpNote({ what: "bookmark", quote: "", from: placeAt(11, 0), madeAt: DAY });
    const known = { ...KNOWN, outlines: new Map(), fixed: new Set([note.editionId]) };
    expect(writeFile({ ...toSave([note]), known })).toContain("Page 12 · January 2, 1970");
  });

  it.each([
    [["Out", "Home"], "Home · 0:25"],
    [["", ""], "Chapter 2 · 0:25"],
    [[], "1:25"],
  ])("says the time of a bookmark in a recording with the chapters %j", (titles, place) => {
    const chapters = titles.map((title, number) => ({ title, startsAt: number * 60 }));
    const from = { ...placeAt(titles.length > 0 ? 1 : 0, 0), secondsBefore: 85 };
    const note = madeUpNote({ what: "bookmark", quote: "", from, madeAt: DAY });
    const recordings = new Map([[note.editionId, { seconds: 200, chapters, parts: [] }]]);
    const file = writeFile({ ...toSave([note]), known: { ...KNOWN, recordings } });
    expect(file).toContain(`${place} · January 2, 1970`);
  });

  it("keeps the notes of a book that nobody knows any more", () => {
    const file = writeFile(toSave([madeUpNote({ bookId: "gone", quote: "Still here." })]));
    expect(file).toContain("No longer here");
    expect(file).toContain("Still here.");
  });

  it("goes to the device under a name that says what it is", async () => {
    const { context, saved } = startApp();
    expect(await saveNotes(context, toSave(HUNDRED))).toEqual({ ok: true, value: true });
    expect(saved.map(({ name }) => name)).toEqual(["Hoglit notes.md"]);
    const [file] = saved;
    if (!(file?.content instanceof Blob)) throw new Error("The notes come as a Blob.");
    expect(await file.content.text()).toBe(writeFile(toSave(HUNDRED)));
  });
});

describe("the groups of the list", () => {
  it("begin with the book that has the latest note", () => {
    const notes = [
      madeUpNote({ id: "a", bookId: "old", changedAt: 1 }),
      madeUpNote({ id: "b", bookId: "walden", changedAt: 3 }),
      madeUpNote({ id: "c", bookId: "old", changedAt: 2 }),
    ];
    expect(groupNotes(notes, KNOWN).map(({ bookId }) => bookId)).toEqual(["walden", "old"]);
  });
});
