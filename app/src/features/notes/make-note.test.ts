// What becomes of the selected words and of the open page.
import { describe, expect, it } from "vitest";
import { madeUpNote, placeAt } from "@app/core/notes/kit";
import { madeUpBook } from "@app/app/reading/kit";
import {
  bookmarkBefore,
  bookmarkInRecording,
  bookmarkOf,
  bookmarkOn,
  highlightOf,
  lastColour,
} from "./make-note.ts";

const PLACE = { ...placeAt(1, 40), around: { before: "It was ", after: " a dark night " } };
const BOOK = madeUpBook({
  editionId: "walden-text",
  shown: { place: PLACE, isEnd: false },
  seenMarks: ["n2"],
});

describe("a new note", () => {
  it("is a highlight with the words themselves", () => {
    const text = { from: placeAt(0, 2), to: placeAt(0, 9), words: "the sea", down: 0.5 };
    expect(highlightOf(BOOK, text, "blue")).toEqual({
      bookId: "walden",
      editionId: "walden-text",
      what: "highlight",
      from: text.from,
      to: text.to,
      quote: "the sea",
      colour: "blue",
    });
  });

  it("is a bookmark that says how the page goes on", () => {
    expect(bookmarkOf(BOOK)).toMatchObject({
      what: "bookmark",
      from: PLACE,
      quote: "a dark night",
    });
  });

  it.each([
    ["CHAPTER I.Down the Rabbit-Hole", "CHAPTER I. Down the Rabbit-Hole"],
    ["ГЛАВА I.Из дневника", "ГЛАВА I. Из дневника"],
    ["The U.S.A. and 3.5 miles.", "The U.S.A. and 3.5 miles."],
  ])("says %s as it is read", (after, quote) => {
    const place = { ...PLACE, around: { before: "", after } };
    expect(bookmarkOf({ ...BOOK, shown: { place, isEnd: false } }).quote).toBe(quote);
  });
});

describe("the bookmark of the page", () => {
  it("is one that can be seen on it, and no highlight", () => {
    const highlight = madeUpNote({ id: "n2" });
    const elsewhere = madeUpNote({ id: "n3", what: "bookmark" });
    expect(bookmarkOn(BOOK, [highlight, elsewhere])).toBeUndefined();
    const here = madeUpNote({ id: "n2", what: "bookmark" });
    expect(bookmarkOn(BOOK, [elsewhere, here])).toBe(here);
  });
});

describe("the colour that a new highlight gets", () => {
  it("is yellow at first, and then the one that was taken last", () => {
    expect(lastColour([])).toBe("yellow");
    const notes = [
      madeUpNote({ colour: "green", changedAt: 5 }),
      madeUpNote({ colour: "pink", changedAt: 3 }),
    ];
    expect(lastColour(notes)).toBe("green");
  });

  it("is yellow when this version does not know the last one", () => {
    expect(lastColour([madeUpNote({ colour: "ultraviolet" })])).toBe("yellow");
  });
});

describe("a bookmark in a recording", () => {
  const ABOUT = {
    bookId: "walden",
    editionId: "walden-sound",
    title: "Walden",
    language: "en",
    cover: undefined,
    chapterCount: 2,
  };
  const CHAPTER = { title: "", number: 1, startsAt: 60, endsAt: 160 };
  const made = bookmarkInRecording(ABOUT, { chapter: CHAPTER, position: 85.4 });
  const kept = madeUpNote({ ...made, id: "n1" });

  it("keeps the second and the chapter", () => {
    expect(made).toMatchObject({
      editionId: "walden-sound",
      what: "bookmark",
      quote: "",
      from: { chapter: 1, secondsBefore: 85 },
    });
  });

  it.each([
    [84.9, undefined],
    [85, "n1"],
    [94.9, "n1"],
    [95, undefined],
  ])("at second %d the one that has just passed is %s", (position, id) => {
    expect(bookmarkBefore(ABOUT, position, [kept])?.id).toBe(id);
  });

  it("is not that of another recording, and no place in a text", () => {
    const others = [
      madeUpNote({ ...kept, editionId: "other" }),
      madeUpNote({ what: "bookmark", editionId: "walden-sound" }),
    ];
    expect(bookmarkBefore(ABOUT, 86, others)).toBeUndefined();
  });
});
