// Which characters count, and what a word is. Both numbers are stored. A changed number of characters is a new
// COUNTING_RULE; a changed number of words is not, because no place moves.
import {
  COUNTING_RULE,
  countCharacters,
  countedText,
  countWords,
  offsetAfter,
} from "@app/core/text";
import { readMarkedText, readText } from "@app/samples";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

describe("counting rule 1", () => {
  it.each([
    ["letters and signs", "Да, да.", 7],
    ["no soft hyphen", "та\u00adра\u00adлеж\u00ad", 7],
    ["every gap as it stands", " a\n\t  b ", 8],
    ["a no-break space", "10\u00a0ч.", 5],
    ["characters without width", "a\u200b\u2060\u200d\ufeffb", 6],
    ["a hyphen that does not break", "по\u2011добре", 8],
    ["an accent of its own", "е\u0301", 2],
    ["an accent in its letter", "é", 1],
    ["an emoji as its two units", "😀", 2],
    ["nothing in an empty text", "", 0],
  ])("counts %s", (_what, text, characters) => {
    expect(countCharacters(text)).toBe(characters);
    expect(COUNTING_RULE).toBe(1);
  });

  it("gives the same numbers for a chapter as when the rule was written", () => {
    expect(countCharacters(readText("alice-1"))).toBe(11_339);
    expect(countCharacters(readText("chestnut-yard-1"))).toBe(2431);
  });
});

describe("offsetAfter", () => {
  it.each([
    ["the first character", "abc", { count: 0 }, 0],
    ["a later one", "abc", { count: 2 }, 2],
    ["the end", "abc", { count: 3 }, 3],
    ["the end when the text is shorter", "abc", { count: 9 }, 3],
    ["the letter and not the soft hyphens before it", "a\u00ad\u00adbc", { count: 1 }, 3],
    ["the first letter behind a soft hyphen", "\u00adabc", { count: 0 }, 1],
    ["a place counted from the middle", "a\u00adbc\u00add", { count: 2, from: 2 }, 5],
  ])("finds %s", (_what, text, place, offset) => {
    expect(offsetAfter(text, place)).toBe(offset);
  });
});

describe("countWords", () => {
  it.each([
    ["words with signs around them", "„Ела!“ — каза (тихо) Мира.", 4],
    ["one with a hyphen or an apostrophe inside", "по-добре don’t ain't", 3],
    ["numbers", "На 12.10.2025 г. в 21:30", 5],
    ["words with a dash between them", "sterling—something 1914–1918 me!--cried", 6],
    ["words with a horizontal bar between them", "да―не", 2],
    ["words with an ellipsis between them", "музея…от well...you да..не", 6],
    ["no sign alone", "— … * * * 😀 -- ...", 0],
    ["a no-break space as a gap", "10\u00a0ч.", 2],
    ["a line break as a gap", "Дума\nдума", 2],
    ["one with a soft hyphen", "та\u00adра\u00adлеж", 1],
    ["a dash whose hyphens a soft one parts", "sterling-\u00ad-something", 2],
    ["one with a character without width", "без\u200bкраен без\ufeffкраен", 2],
    ["one with an accent of its own", "е\u0301 cafe\u0301s", 2],
    ["one that begins with a sign", "’em $30", 2],
    ["one number that is a sign of its own", "Ⅳ ½", 2],
    ["nothing in an empty text", "", 0],
  ])("counts %s", (_what, text, words) => {
    expect(countWords(text)).toBe(words);
  });

  it("gives the same numbers for a chapter as when the rule was written", () => {
    expect(countWords(readText("alice-1"))).toBe(2148);
    expect(countWords(readMarkedText("chestnut-yard-2").text)).toBe(430);
  });
});

// When one of these fails, the message holds a seed and a path. `fc.assert(property, { seed, path, endOnFailure: true })`
// runs that case again; copy the text it ends with into a table above.
describe("any text", () => {
  /** Whole characters, each with or without soft hyphens around it: an emoji is not cut in two. */
  const anyPieces = fc.array(
    fc.record({
      character: fc.oneof(
        fc.constantFrom("а", "1", " ", ".", "-", "—", "…", "\u0301", "\u200b", "😀"),
        fc.string({ unit: "binary", minLength: 1, maxLength: 1 }).map(countedText),
      ),
      hyphens: fc.constantFrom("", "\u00ad", "\u00ad\u00ad"),
    }),
  );

  it("has the same characters and words with soft hyphens anywhere", async () => {
    await fc.assert(
      fc.property(anyPieces, (pieces) => {
        const text = pieces.map(({ character }) => character).join("");
        const hyphenated = pieces.map(({ character, hyphens }) => hyphens + character).join("");
        expect(countedText(hyphenated)).toBe(text);
        expect(countCharacters(hyphenated)).toBe(text.length);
        expect(countWords(hyphenated)).toBe(countWords(text));
      }),
    );
  });

  // Rule 1 in other words than those of the code: whatever else a file may hold counts as it stands.
  it("loses its soft hyphens and nothing else", async () => {
    const anyUnit = fc.oneof(
      fc.constantFrom(
        "\u00ad",
        "\r\n",
        "\t",
        "\f",
        "\u2028",
        "\u034f",
        "\u200c",
        "\ufeff",
        "е\u0301",
      ),
      fc.string({ unit: "binary", maxLength: 2 }),
    );
    await fc.assert(
      fc.property(fc.array(anyUnit), (pieces) => {
        const text = pieces.join("");
        const units = text.split("").filter((unit) => unit !== "\u00ad");
        expect(countedText(text)).toBe(units.join(""));
        expect(countCharacters(text)).toBe(units.length);
      }),
    );
  });

  it("finds every counted character again", async () => {
    await fc.assert(
      fc.property(fc.array(fc.constantFrom("а", " ", "\u00ad")), (pieces) => {
        const text = pieces.join("");
        const found = Array.from(countedText(text), (_character, count) =>
          offsetAfter(text, { count }),
        );
        expect(found.map((offset) => text[offset]).join("")).toBe(countedText(text));
        expect(found.map((offset) => countCharacters(text.slice(0, offset)))).toEqual([
          ...found.keys(),
        ]);
        expect(offsetAfter(text, { count: countCharacters(text) })).toBe(text.length);
      }),
    );
  });
});

// A pattern for a whole word throws, because it remembers a choice for each of its characters.
it.each(["а", "а."])("counts one word of ten million characters, a row of %j", (piece) => {
  expect(countWords(piece.repeat(10_000_000 / piece.length))).toBe(1);
});

it.each(["“", ".", "- ", "а", "а.", "—"])(
  "counts a long row of %j as fast as any other text",
  (piece) => {
    // A chapter of 233,000 characters takes a few milliseconds; a pattern that explodes takes minutes and passes the limit.
    const text = piece.repeat(200_000);
    expect(countWords(text)).toBeLessThanOrEqual(200_000);
    expect(countCharacters(text)).toBe(text.length);
  },
);
