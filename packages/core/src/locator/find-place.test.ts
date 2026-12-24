// A written place is found again, in the same chapter and in one whose text has changed. The rules for changed words, one by
// one: find-changed-words.test.ts.
import type { Locator } from "@app/core/contracts";
import { findPlace, writeLocator } from "@app/core/locator";
import { countCharacters } from "@app/core/text";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { hyphenate, replaceWords, wordsOf } from "./test/changed-texts.ts";
import { SAMPLE_CHAPTERS } from "./test/sample-chapters.ts";
import { ALICE, OFFSET, WRITTEN } from "./test/written-place.ts";

describe("findPlace, in the same text", () => {
  it("finds the letter by its count, and the words agree", () => {
    expect(findPlace(ALICE, WRITTEN)).toEqual({ offset: OFFSET, words: "same" });
  });

  it("finds a chapter without text", () => {
    const locator = writeLocator("", { chapter: 0, offset: 0 });
    expect(findPlace("", locator)).toEqual({ offset: 0, words: "same" });
  });
});

describe("findPlace, when the count is wrong", () => {
  it.each([0, OFFSET - 1, OFFSET + 1, ALICE.length, 1_000_000])(
    "believes the words and not the count %i",
    (charactersBefore) => {
      const found = findPlace(ALICE, { ...WRITTEN, charactersBefore });
      expect(found).toEqual({ offset: OFFSET, words: "moved" });
    },
  );

  it("finds words that moved with the text in front of them", () => {
    const found = findPlace(`A new foreword.\n${ALICE}`, WRITTEN);
    expect(found).toEqual({ offset: OFFSET + 16, words: "moved" });
  });

  it("does not ask which counting rule the count came from: the words decide", () => {
    const locator = { ...WRITTEN, countingRule: 2, charactersBefore: OFFSET - 30 };
    expect(findPlace(ALICE, locator)).toEqual({ offset: OFFSET, words: "moved" });
  });

  it("believes whole words before the verse much like them to which the count now points", () => {
    const [first = "", second = "", third = ""] = ["goose", "robin", "piper"].map(
      (gift) => `On that day my true love sent to me one ${gift}, and we sang until the evening.\n`,
    );
    const offset = first.length + second.indexOf("my true love");
    const locator = writeLocator(first + second + third, { chapter: 0, offset });
    const foreword = "la ".repeat(first.length).slice(0, first.length);
    const found = findPlace(foreword + first + second + third, locator);
    expect(found).toEqual({ offset: offset + foreword.length, words: "moved" });
  });

  // "x" stands at 0, 10 and 20; both texts around each are the same three letters.
  it.each([
    [1, 0],
    [4, 0],
    [5, 10],
    [14, 10],
    [15, 20],
    [99, 20],
  ])(
    "takes of three equal places the one nearest to the count %i, the later of two as near",
    (charactersBefore, offset) => {
      const text = "xyz.......xyz.......xyz";
      const around = { before: "", after: "xyz" };
      expect(findPlace(text, { ...WRITTEN, charactersBefore, around }).offset).toBe(offset);
    },
  );
});

describe("findPlace, when the words are gone", () => {
  const without = ALICE.slice(0, OFFSET - 100) + ALICE.slice(OFFSET + 100);

  it("goes as far into the chapter as the place was, and says so", () => {
    const { offset, words } = findPlace(without, WRITTEN);
    expect(words).toBe("gone");
    expect(offset).toBe(Math.round((OFFSET / ALICE.length) * without.length));
  });

  it.each([
    ["the text of a chapter that had none", "abcdefghij", { before: "", after: "" }, 5],
    ["no text any more", "", WRITTEN.around, 0],
    ["the middle of an emoji", "🦔🦔🦔🦔🦔", { before: "a", after: "b" }, 4],
  ])("answers for %s", (_what, text, around, offset) => {
    const locator = { ...WRITTEN, charactersBefore: 5, around, progress: 0.5 };
    expect(findPlace(text, locator)).toEqual({ offset, words: "gone" });
  });
});

// When one of these fails, the message holds a seed and a path. `fc.assert(property, { seed, path, endOnFailure: true })`
// runs that case again; copy what it ends with into a table above.
describe.each(SAMPLE_CHAPTERS)("any place in $name", ({ text }) => {
  const words = wordsOf(text);

  it("is found again, with soft hyphens in either text or in both", async () => {
    const anyGaps = fc.array(fc.integer({ min: 1, max: 12 }), { minLength: 1, maxLength: 5 });
    await fc.assert(
      fc.property(fc.nat(text.length), anyGaps, anyGaps, (offset, gaps, otherGaps) => {
        const locator = writeLocator(text, { chapter: 0, offset });
        for (const page of [text, hyphenate(text, gaps), hyphenate(text, otherGaps)]) {
          const found = findPlace(page, locator);
          expect(found.words).toBe("same");
          expect(countCharacters(page.slice(0, found.offset))).toBe(offset);
          expect(writeLocator(page, { chapter: 0, offset: found.offset })).toEqual(locator);
        }
      }),
    );
  });

  it("is found again after 1 % of the words were changed", async () => {
    // One word in each hundred, anywhere in it: so two changed ones may also stand side by side.
    const hundreds = Math.ceil(words.length / 100);
    const anyWord = fc.constantFrom(...words).map(({ word }) => word);
    const anyChanges = fc.array(fc.tuple(fc.nat(99), anyWord), {
      minLength: hundreds,
      maxLength: hundreds,
    });
    // Behind the last two words too little is left to tell which of the letters there are new.
    const anyPlace = fc.nat(words.length - 3);
    await fc.assert(
      fc.property(anyPlace, anyChanges, (place, changes) => {
        const newWords = new Map(changes.map(([at, word], i) => [i * 100 + at, word]));
        const changed = replaceWords(text, newWords);
        const locator = writeLocator(text, { chapter: 0, offset: words[place]?.offset ?? 0 });
        const found = findPlace(changed.text, locator);

        const { offset, word } = changed.words[place] ?? { offset: 0, word: "" };
        const wordBefore = changed.words[place - 1]?.offset ?? 0;
        expect(found.words).not.toBe("gone");
        // Of a word that was itself replaced no letter is left: then the answer lies in the new one, or behind it. When the
        // word before it is new as well, nothing tells which of the two is which.
        const isNew = newWords.has(place);
        const earliest = isNew && newWords.has(place - 1) ? wordBefore : offset;
        expect(found.offset).toBeGreaterThanOrEqual(earliest);
        expect(found.offset).toBeLessThanOrEqual(isNew ? offset + word.length + 1 : offset);
      }),
    );
  });
});

describe("any place in any text", () => {
  const anyText = fc.string({ unit: "binary", maxLength: 300 });
  const anySide = fc.string({ unit: "binary", maxLength: 100 });
  const anyLocator: fc.Arbitrary<Locator> = fc.record({
    chapter: fc.nat(),
    charactersBefore: fc.maxSafeNat(),
    countingRule: fc.integer({ min: 1 }),
    around: fc.record({ before: anySide, after: anySide }),
    progress: fc.double({ min: 0, max: 1, noNaN: true }),
  });

  it("gets an answer inside the text, whoever wrote it", async () => {
    await fc.assert(
      fc.property(anyText, anyLocator, (text, locator) => {
        const { offset } = findPlace(text, locator);
        expect(Number.isInteger(offset)).toBe(true);
        expect(offset).toBeGreaterThanOrEqual(0);
        expect(offset).toBeLessThanOrEqual(text.length);
      }),
    );
  });
});

describe("a chapter of 480,000 characters", () => {
  // It takes a few milliseconds. A search that compares the words with every letter takes seconds and passes the limit.
  it.each([
    ["one letter, over and over", "а".repeat(480_000)],
    ["the same chapter, over and over", ALICE.repeat(43).slice(0, 480_000)],
  ])("is searched as fast when it is %s", (_what, text) => {
    const locator = writeLocator(text, { chapter: 0, offset: 470_000 });
    const around = { before: `${locator.around.before.slice(1)}ж`, after: locator.around.after };
    expect(findPlace(text, locator).words).toBe("same");
    expect(findPlace(text, { ...locator, around }).words).toBe("changed");
    expect(
      findPlace(text, { ...locator, around: { before: "ш".repeat(200), after: "" } }).words,
    ).toBe("gone");
  });
});
