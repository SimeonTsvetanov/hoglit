// What becomes of highlights when the reader selects words that are highlighted already.
import { valueOf } from "@app/core/contracts/kit";
import { madeUpNote, placeAt } from "@app/core/notes/kit";
import { describe, expect, it } from "vitest";
import { createNotesStore, type NewNote, type NotesStore } from "./notes-store.ts";
import { highlightOver, highlightsUnder, removeHighlights } from "./over-highlights.ts";
import { startApp } from "./test/made-up-app.ts";

const BOOK = { bookId: "walden", editionId: "walden" };

/** A highlight from one letter of the first chapter to another. */
const highlight = (from: number, to: number, more: Partial<NewNote> = {}): NewNote => ({
  ...BOOK,
  what: "highlight",
  from: placeAt(0, from),
  to: placeAt(0, to),
  quote: "The sea.",
  colour: "yellow",
  ...more,
});

const span = (from: number, to: number) => ({ from: placeAt(0, from), to: placeAt(0, to) });

/** Starts the app with these highlights in it. */
async function startWith(...notes: readonly NewNote[]): Promise<NotesStore> {
  const store = createNotesStore(startApp().context);
  await store.reload();
  for (const note of notes) valueOf(await store.add(note));
  return store;
}

const shown = (store: NotesStore): readonly string[] =>
  store
    .current()
    .notes.map(
      ({ from, to, colour, text }) =>
        `${String(from.charactersBefore)}-${String(to?.charactersBefore)} ${String(colour)}${text === undefined ? "" : ` "${text}"`}`,
    )
    .toSorted();

describe("highlightsUnder", () => {
  const notes = [
    madeUpNote({ id: "before", ...highlight(0, 10) }),
    madeUpNote({ id: "inside", ...highlight(12, 15) }),
    madeUpNote({ id: "across", ...highlight(18, 30) }),
    madeUpNote({ id: "other book", ...highlight(12, 15), bookId: "emma" }),
    madeUpNote({ id: "other edition", ...highlight(12, 15), editionId: "walden-2" }),
    madeUpNote({ id: "bookmark", ...highlight(12, 12), what: "bookmark", to: undefined }),
  ];

  it("finds every highlight of the book that shares a letter with the words", () => {
    const under = highlightsUnder(notes, BOOK, span(10, 20));
    expect(under.map(({ id }) => id)).toEqual(["inside", "across"]);
  });

  it("finds none where the words only touch a highlight", () => {
    expect(highlightsUnder(notes, BOOK, span(10, 12))).toEqual([]);
  });
});

describe("highlightOver", () => {
  it("gives a highlight of exactly these words the new colour, and keeps its text", async () => {
    const store = await startWith(highlight(5, 9, { text: "Mine." }));
    const under = highlightsUnder(store.current().notes, BOOK, span(5, 9));
    const kept = await highlightOver(store, under, highlight(5, 9, { colour: "blue" }));
    expect(kept).toEqual({ ok: true, value: under[0]?.id });
    expect(shown(store)).toEqual(['5-9 blue "Mine."']);
  });

  it("puts one highlight in the place of those below, with what was written to them", async () => {
    const store = await startWith(
      highlight(0, 6, { text: "First." }),
      highlight(8, 14, { colour: "pink", text: "Second." }),
      highlight(40, 50),
    );
    const under = highlightsUnder(store.current().notes, BOOK, span(4, 10));
    expect(
      valueOf(await highlightOver(store, under, highlight(4, 10, { colour: "green" }))),
    ).toBeTypeOf("string");
    expect(shown(store)).toEqual(['4-10 green "First.\n\nSecond."', "40-50 yellow"]);
    expect(store.current().removed.size).toBe(0);
  });

  it("is a plain new highlight where none lies below", async () => {
    const store = await startWith(highlight(0, 6));
    await highlightOver(store, [], highlight(10, 12, { colour: "pink" }));
    expect(shown(store)).toEqual(["0-6 yellow", "10-12 pink"]);
  });
});

describe("removeHighlights", () => {
  it("removes them, and each can come back", async () => {
    const store = await startWith(highlight(0, 6), highlight(8, 14));
    const [first, second] = store.current().notes;
    expect(await removeHighlights(store, store.current().notes)).toBeUndefined();
    expect(shown(store)).toEqual([]);
    expect([...store.current().removed.keys()].toSorted()).toEqual(
      [first?.id, second?.id].toSorted(),
    );
  });
});
