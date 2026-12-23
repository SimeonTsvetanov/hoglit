import { describe, expect, it } from "vitest";
import { readMarks } from "./marked-text.ts";

describe("readMarks", () => {
  it("takes each line for a sentence and an empty line for the end of a paragraph", () => {
    expect(readMarks("A.\nB.\n\nC.\n")).toEqual({
      text: "A. B.\n\nC.",
      paragraphs: [["A.", "B."], ["C."]],
    });
  });

  it.each([
    { name: "before the text", file: "# note\n\nA.\nB.\n\nC.\n" },
    { name: "between two sentences", file: "A.\n# note\nB.\n\nC.\n" },
    { name: "between two paragraphs", file: "A.\nB.\n\n# note\n\nC.\n" },
    { name: "at the end, without a line break", file: "A.\nB.\n\nC.\n# note" },
  ])("leaves a comment out: $name", ({ file }) => {
    expect(readMarks(file).paragraphs).toEqual([["A.", "B."], ["C."]]);
  });

  it("finds no empty sentence where two empty lines stand", () => {
    expect(readMarks("A.\n\n\nB.\n").paragraphs).toEqual([["A."], ["B."]]);
  });
});
