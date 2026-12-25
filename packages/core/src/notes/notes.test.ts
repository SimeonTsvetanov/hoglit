// The record of a note, the order of the notes of a book, and the file in which they go out.
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { markOf, NOTE, notesOfBook, type NotesWording, writeNotes } from "@app/core/notes";
import { madeUpNote, placeAt } from "./test/made-up-note.ts";

const WORDING: NotesWording = {
  describe: ({ from }) => `Chapter ${String(from.chapter + 1)}`,
  bookmark: "Bookmark",
};

describe("the kind note", () => {
  it("takes a bookmark with nothing but its place, and a highlight with everything", () => {
    const highlight = madeUpNote({ text: "Mine" });
    const bookmark = {
      ...highlight,
      what: "bookmark",
      quote: "",
      to: undefined,
      colour: undefined,
    };
    for (const note of [highlight, bookmark]) {
      expect(z.safeParse(z.object(NOTE.fields), note).success).toBe(true);
    }
  });
});

describe("notesOfBook", () => {
  it("gives those of the one book in the order of its text, and at one place the older first", () => {
    const notes = [
      madeUpNote({ id: "late", from: placeAt(2, 5) }),
      madeUpNote({ id: "younger", from: placeAt(1, 7), madeAt: 9 }),
      madeUpNote({ id: "elsewhere", bookId: "dracula" }),
      madeUpNote({ id: "older", from: placeAt(1, 7), madeAt: 3 }),
    ];
    expect(notesOfBook(notes, "walden").map(({ id }) => id)).toEqual(["older", "younger", "late"]);
  });
});

describe("markOf", () => {
  it("marks a highlight in its colour, and a bookmark at one place without any", () => {
    const highlight = madeUpNote();
    expect(markOf(highlight)).toEqual({
      id: "n1",
      from: highlight.from,
      to: highlight.to,
      tone: "yellow",
    });
    const bookmark = madeUpNote({ what: "bookmark", to: undefined, colour: undefined });
    expect(markOf(bookmark)).toMatchObject({ from: bookmark.from, to: bookmark.from });
    expect(markOf(bookmark).tone).toBeUndefined();
  });
});

describe("writeNotes", () => {
  it("writes each book under its title: the words of the book, those of the reader, and the place", () => {
    const text = writeNotes(
      [
        {
          title: "Walden",
          authors: ["Henry David Thoreau"],
          notes: [
            madeUpNote({ id: "b", what: "bookmark", quote: "", from: placeAt(3, 0) }),
            madeUpNote({ id: "a", quote: "One.\nTwo.", text: "Mine", from: placeAt(1, 0) }),
          ],
        },
        { title: "Under the Yoke", authors: [], notes: [madeUpNote()] },
      ],
      WORDING,
    );
    expect(text).toBe(`# Walden

Henry David Thoreau

> One.
> Two.

Mine

— Chapter 2

— Bookmark · Chapter 4

# Under the Yoke

> The sea.

— Chapter 1
`);
  });

  it("loses none of a hundred, and keeps signs of Markdown as the letters that they are", () => {
    const notes = Array.from({ length: 100 }, (_, at) =>
      madeUpNote({ id: String(at), quote: `*${String(at)}* [x] #`, from: placeAt(0, at) }),
    );
    const text = writeNotes([{ title: "A_B", authors: [], notes }], WORDING);
    const read = [...text.matchAll(/^> (.*)$/gm)].map(([, line = ""]) =>
      line.replaceAll(/\\(.)/g, "$1"),
    );
    expect(read).toEqual(notes.map(({ quote }) => quote));
    expect(text).toContain(String.raw`# A\_B`);
  });
});
