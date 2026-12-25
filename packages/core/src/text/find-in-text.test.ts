import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { canSearchFor, prepareTextSearch } from "./find-in-text.ts";
import { foldText } from "./folded-text.ts";

/** Returns the pieces of the text that a search finds. */
function find(text: string, typed: string, lines?: readonly number[]): readonly string[] {
  return prepareTextSearch(text, lines)(typed).map(({ from, to }) => text.slice(from, to));
}

describe("prepareTextSearch", () => {
  it.each([
    ["The house, a housemaid and THE HOUSE.", "house", ["house", "house", "HOUSE"]],
    ["Домът на Иван. Вкъщи, у дома.", "дом", ["Дом", "дом"]],
    ["He said: “Don’t stop!”", "said dont stop", ["said: “Don’t stop"]],
    ["ѝ каза, че ще дойде", "и каза", ["ѝ каза"]],
    ["той чака, йод", "йод", ["йод"]],
    ["cafe\u0301 and café", "cafe", ["cafe\u0301", "café"]],
    [
      "ex\u00adtra\u00ador\u00addi\u00adna\u00adry",
      "extraordinary",
      ["ex\u00adtra\u00ador\u00addi\u00adna\u00adry"],
    ],
    ["Die Straße", "strasse", ["Straße"]],
    ["the ﬁrst", "first", ["ﬁrst"]],
    ["aaaa", "aa", ["aa", "aa"]],
    ["你好世界", "好", ["好"]],
    ["nothing of it", "sea", []],
  ])("finds in %j what %j means", (text, typed, found) => {
    expect(find(text, typed)).toEqual(found);
  });

  it("parts two words at a new line, though the text has no space there", () => {
    const text = "CHAPTER IDown the Rabbit-Hole";
    expect(find(text, "chapter i down", [9])).toEqual(["CHAPTER IDown"]);
    expect(find(text, "idown", [9])).toEqual([]);
  });

  it("finds nothing for one letter, a space or a comma, which stand everywhere", () => {
    for (const typed of ["", " ", ",", "a", "…"]) {
      expect(canSearchFor(typed)).toBe(false);
      expect(find("a, a … a", typed)).toEqual([]);
    }
  });

  it("finds every occurrence, each at the letters that were typed", async () => {
    const words = fc.constantFrom(
      "sea",
      "Море",
      "“Йод”",
      "e\u0301t",
      "a",
      "—",
      "ﬁ",
      "Σας",
      "x\u00ady",
    );
    await fc.assert(
      fc.property(fc.array(words, { maxLength: 30 }), words, (text, typed) => {
        const joined = text.join(" ");
        const found = find(joined, typed);
        for (const piece of found) expect(foldText(piece)).toBe(foldText(typed));
        const wanted = foldText(typed);
        const count = wanted.length < 2 ? 0 : foldText(joined).split(wanted).length - 1;
        expect(found).toHaveLength(count);
      }),
    );
  });
});
