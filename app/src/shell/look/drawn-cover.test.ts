import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chooseField, FIELD_COUNT, fitWords } from "./drawn-cover.ts";

const wordsOf = (title: string, authors: readonly string[] = []) => fitWords({ title, authors });

describe("the words of a drawn cover", () => {
  it.each([
    ["Под игото", "large"],
    ["Островът на съкровищата", "small"],
    ["The Gift of the Magi", "medium"],
    ["Франкенщайн", "small"],
    ["Чародейка", "medium"],
    ["Магьосници", "small"],
    ["Под игото и други разкази за децата!", "medium"],
    ["Под игото и други разкази за дечицата", "small"],
    ["Moby-Dick", "large"],
  ])("are whole, and %s is %s", (title, size) => {
    expect(wordsOf(title)).toEqual({ title, size, authors: "", isWhole: true });
  });

  it("end between two words, without the comma that stood there, and say so", () => {
    const long = "The Life and Strange Surprizing Adventures of Robinson, of York, Mariner";
    expect(wordsOf(long)).toMatchObject({
      title: "The Life and Strange Surprizing Adventures of Robinson…",
      isWhole: false,
    });
    expect(wordsOf("Tales", ["Jacob Grimm", "Wilhelm Grimm", "Somebody Else"])).toMatchObject({
      title: "Tales",
      authors: "Jacob Grimm, Wilhelm…",
      isWhole: false,
    });
  });

  it("have room for authors of 26 letters", () => {
    expect(wordsOf("Tales", ["Alexandre Dumas, the elder"])).toMatchObject({ isWhole: true });
    expect(wordsOf("Tales", ["Alexandre Dumas, the elder."])).toMatchObject({ isWhole: false });
  });

  it.each([
    [
      "Die Donaudampfschifffahrtsgesellschaftskapitaensmuetzenfabrik am Wasser",
      "Die Donaudampfschifffahrtsgesellschaftskapitaensmuetzen…",
    ],
    [`A ${"b".repeat(80)}`, `A ${"b".repeat(53)}…`],
    ["—".repeat(80), `${"—".repeat(55)}…`],
  ])("say as much of %s as there is room for", (title, shown) => {
    expect(wordsOf(title).title).toBe(shown);
  });

  it("never end in half a character", () => {
    expect(wordsOf("🦔".repeat(100)).title).toMatch(/^(🦔)+…$/u);
  });

  it("are the title itself, or its beginning and a sign that more follows", async () => {
    await fc.assert(
      fc.property(fc.string({ unit: "grapheme", maxLength: 200 }), (title) => {
        const words = wordsOf(title);
        expect(words.title.length).toBeLessThanOrEqual(56);
        if (words.isWhole) expect(words.title).toBe(title);
        else {
          expect(words.title.endsWith("…")).toBe(true);
          expect(title.startsWith(words.title.slice(0, -1))).toBe(true);
        }
      }),
    );
  });
});

describe("the colour of a drawn cover", () => {
  const fields = Array.from({ length: 600 }, (_, number) => chooseField(`book-${String(number)}`));

  it("is the same one for a book every time, and every colour comes about as often", () => {
    expect(chooseField("book-7")).toBe(fields[7]);
    for (const field of Array.from({ length: FIELD_COUNT }, (_, index) => index + 1)) {
      expect(fields.filter((one) => one === field).length).toBeGreaterThan(
        fields.length / FIELD_COUNT / 2,
      );
    }
  });
});
