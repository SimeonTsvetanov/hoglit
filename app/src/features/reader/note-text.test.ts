import type { ChapterText } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { noteTextAt } from "./note-text.ts";

/** Makes the text of a chapter of its paragraphs. */
function chapterOf(...paragraphs: readonly string[]): ChapterText {
  const lines: number[] = [];
  let text = "";
  for (const paragraph of paragraphs) {
    lines.push(text.length);
    text += paragraph;
  }
  return { text, lines, language: "en" };
}

describe("noteTextAt", () => {
  const chapter = chapterOf("The story ends.", "[1] A town in the north.", "[2] A river.");

  it("gives the paragraph of the note, and not the note after it", () => {
    expect(noteTextAt(chapter, 15)).toBe("[1] A town in the north.");
    expect(noteTextAt(chapter, 39)).toBe("[2] A river.");
  });

  it("begins with the paragraph when the link leads to a letter near its beginning", () => {
    expect(noteTextAt(chapter, 19)).toBe("[1] A town in the north.");
  });

  it("takes the next paragraph when the first holds only the number", () => {
    const apart = chapterOf("Text.", "1", "A town in the north.", "2", "A river.");
    expect(noteTextAt(apart, 5)).toBe("1 A town in the north.");
  });

  it("begins with the goal itself when that stands deep in a long paragraph", () => {
    const long = chapterOf(`${"word ".repeat(60)}here it is.`);
    expect(noteTextAt(long, 300)).toBe("here it is.");
  });

  it("leaves out soft hyphens, which the count leaves out too, and tidies the spaces", () => {
    expect(noteTextAt(chapterOf("So\u00ADme  words\n here."), 0)).toBe("Some words here.");
  });

  it("cuts a long note at the end of a word", () => {
    const cut = noteTextAt(chapterOf("word ".repeat(400)), 0);
    expect(cut.length).toBeLessThanOrEqual(600);
    expect(cut).toMatch(/word…$/);
  });

  it("gives nothing where no words stand", () => {
    expect(noteTextAt(chapterOf("Text.", "1"), 5)).toBe("");
    expect(noteTextAt(chapterOf(""), 0)).toBe("");
  });
});
