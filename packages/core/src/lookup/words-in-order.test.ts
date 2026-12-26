// The list My words, and its file.
import { describe, expect, it } from "vitest";
import { madeUpWord } from "./test/made-up-word.ts";
import { wordsInOrder, writeWords } from "./words-in-order.ts";

const HEADINGS = ["Word", "Meaning", "Sentence", "Book"] as const;

describe("my words", () => {
  it("begin with the one that was looked up last", () => {
    const words = [madeUpWord({ id: "old", savedAt: 1 }), madeUpWord({ id: "new", savedAt: 2 })];
    expect(wordsInOrder(words).map(({ id }) => id)).toEqual(["new", "old"]);
  });

  it("go out as a table, each cell in quotation marks", () => {
    const words = [
      madeUpWord({ word: "began", headword: "begin", sentence: 'He "began",\nand left.' }),
    ];
    expect(writeWords(words, HEADINGS, () => "Walden")).toBe(
      '\ufeff"Word","Meaning","Sentence","Book"\r\n"begin","","He ""began"",\nand left.","Walden"\r\n',
    );
  });

  it("give a program for tables no formula, whatever stands in the book", () => {
    const table = writeWords([madeUpWord({ sentence: "=1+1" })], HEADINGS, () => "");
    expect(table).toContain('"\'=1+1"');
  });
});
