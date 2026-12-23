import { defineWords, type WordFile, type WordFiles } from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";

/** Stands in for `import("./words/<language>.json")`. */
const fileOf =
  <Texts extends WordFile>(texts: Texts) =>
  () =>
    Promise.resolve({ default: texts });

const en = fileOf({ title: "Shelf", empty: "No books here yet." });
const bg = fileOf({ title: "Рафт", empty: "Тук още няма книги." });

describe("defineWords", () => {
  it("returns the loaders as they are and calls none of them", () => {
    const files = {
      en: () => Promise.reject(new Error("Loaded too early")),
      bg: () => Promise.reject(new Error("Loaded too early")),
    };
    expect(defineWords(files)).toBe(files);
  });

  it("knows the keys, so that a misspelt one does not compile", () => {
    expectTypeOf(defineWords({ en, bg })).toEqualTypeOf<WordFiles<"title" | "empty">>();
  });

  it("refuses a module that lacks a language", () => {
    // @ts-expect-error -- `bg` is missing
    defineWords({ en });
  });

  it("refuses a text that one language lacks", () => {
    // @ts-expect-error -- "empty" is missing in Bulgarian
    defineWords({ en, bg: fileOf({ title: "Рафт" }) });
    // @ts-expect-error -- "empty" is missing in English
    defineWords({ en: fileOf({ title: "Shelf" }), bg });
  });
});
