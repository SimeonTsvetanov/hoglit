import type { ChapterText } from "@app/core/contracts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { cutChapter } from "./sentences.ts";

const chapterOf = (text: string, lines: readonly number[] = []): ChapterText => ({
  text,
  lines,
  language: "en",
});
const wordsOf = (chapter: ChapterText): readonly string[] =>
  cutChapter(0, chapter).map(({ words }) => words);

describe("the pieces that a voice says", () => {
  it("are the sentences, each with its place in the text", () => {
    const text = "Down she went. “Well!” thought Alice.";
    const pieces = cutChapter(4, chapterOf(text));
    expect(pieces.map(({ from, to }) => text.slice(from, to))).toEqual([
      "Down she went.",
      "“Well!” thought Alice.",
    ]);
    expect(pieces[0]?.chapter).toBe(4);
  });

  it("do not run on from a heading into the text below it, where no space stands between them", () => {
    expect(wordsOf(chapterOf("The PoolCuriouser and curiouser!", [0, 8]))).toEqual([
      "The Pool",
      "Curiouser and curiouser!",
    ]);
  });

  it("have no soft hyphens and no double spaces", () => {
    expect(wordsOf(chapterOf("A won\u00ADder\u00ADful\n   day."))).toEqual(["A wonderful day."]);
  });

  it("leave out what nobody can say", () => {
    expect(wordsOf(chapterOf("The end.* * *Next.", [0, 8, 13]))).toEqual(["The end.", "Next."]);
  });

  it("cut a very long sentence where a voice takes a breath", () => {
    const part = "and then the rabbit went on and on through the garden, ";
    const pieces = wordsOf(chapterOf(part.repeat(20)));
    expect(pieces.length).toBeGreaterThan(2);
    for (const piece of pieces) expect(piece).toMatch(/garden,$/);
  });

  it("are never too long, never overlap, and lose no letter", () => {
    const letters = fc.constantFrom("a", "Б", " ", ".", ",", "“", "\u00AD", "7", "—", "\n");
    void fc.assert(
      fc.property(fc.array(letters, { maxLength: 1500 }), (all) => {
        const text = all.join("");
        const pieces = cutChapter(0, chapterOf(text));
        let last = 0;
        for (const { from, to, words } of pieces) {
          expect(from).toBeGreaterThanOrEqual(last);
          expect(to).toBeGreaterThan(from);
          expect(words.length).toBeLessThanOrEqual(400);
          last = to;
        }
        const plain = (some: string): string => some.replace(/[^\p{L}\p{N}]/gu, "");
        expect(plain(pieces.map(({ from, to }) => text.slice(from, to)).join(""))).toBe(
          plain(text),
        );
      }),
    );
  });
});
