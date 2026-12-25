// The notes lie on the pages of their book, and only of the text in which their places are counted.
import type { PageMark } from "@app/core/contracts";
import { NOTE } from "@app/core/notes";
import { afterEach, describe, expect, it, vi } from "vitest";
import { madeUpNote } from "@app/core/notes/kit";
import { showOpenBook } from "../../shell/reading/index.ts";
import { madeUpBook } from "@app/app/reading/kit";
import { followBook } from "./follow-book.ts";
import { notesOf } from "./notes-store.ts";
import { startApp } from "./test/made-up-app.ts";

afterEach(() => {
  showOpenBook("walden", undefined);
});

/** Opens the book, and returns the marks that are given to its pages. */
function openBook(): (readonly PageMark[])[] {
  const given: (readonly PageMark[])[] = [];
  showOpenBook("walden", madeUpBook({ mark: (_owner, marks) => void given.push(marks) }));
  return given;
}

describe("the marks of an open book", () => {
  it("are its own notes, and change with them until it closes", async () => {
    const { context, storage } = startApp();
    const notes = [
      madeUpNote({ id: "here" }),
      madeUpNote({ id: "other-book", bookId: "emma" }),
      madeUpNote({ id: "other-text", editionId: "walden-2" }),
    ];
    for (const { id, ...fields } of notes) await storage.change(NOTE, id, () => fields);
    const given = openBook();
    const end = followBook("walden", context);
    await vi.waitFor(() => {
      expect(given.at(-1)?.map(({ id }) => id)).toEqual(["here"]);
    });
    await notesOf(context).change("here", { colour: "blue" });
    expect(given.at(-1)).toMatchObject([{ id: "here", tone: "blue" }]);
    end();
    const count = given.length;
    await notesOf(context).remove("here");
    expect(given).toHaveLength(count);
  });
});
