// Under which words a dictionary is asked for the one that stands in the book.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formsToTry } from "./word-forms.ts";

describe("the forms of a word", () => {
  it.each([
    ["Rabbits", "rabbit"],
    ["ladies", "lady"],
    ["leaves", "leaf"],
    ["boxes", "box"],
    ["wished", "wish"],
    ["hoped", "hope"],
    ["stopped", "stop"],
    ["running", "run"],
    ["lying", "lie"],
    ["happier", "happy"],
    ["quickly", "quick"],
    ["Alice’s", "alice"],
    ["white rabbits", "white rabbit"],
  ])("finds the English %s under %s", (word, wanted) => {
    expect(formsToTry(word, "en-GB")).toContain(wanted);
  });

  it.each([
    ["книгите", "книга"],
    ["Книгата", "книга"],
    ["таралежът", "таралеж"],
    ["таралежи", "таралеж"],
    ["столовете", "стол"],
    ["морето", "море"],
    ["красивата", "красив"],
    ["умните", "умен"],
    ["вълци", "вълк"],
    ["пишеше", "пиша"],
    ["четете", "чета"],
    ["гледахме", "гледам"],
    ["говорим", "говоря"],
  ])("finds the Bulgarian %s under %s", (word, wanted) => {
    expect(formsToTry(word, "bg")).toContain(wanted);
  });

  it("tries the word itself first, and nothing else in a language whose endings nobody has written", () => {
    expect(formsToTry("Reading", "en")[0]).toBe("reading");
    expect(formsToTry("Häuser", "de")).toEqual(["hauser"]);
  });

  it("makes no word of one letter, and never the same one twice", () => {
    void fc.assert(
      fc.property(fc.string(), fc.constantFrom("en", "bg"), (word, language) => {
        const [itself, ...forms] = formsToTry(word, language);
        expect(forms.every((form) => form.length > 1 || form.length >= (itself ?? "").length)).toBe(
          true,
        );
        expect(new Set([itself, ...forms]).size).toBe(forms.length + 1);
      }),
    );
  });
});
