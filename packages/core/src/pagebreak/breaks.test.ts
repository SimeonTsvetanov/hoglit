// What the breaks do to the pages. In the tables a "|" stands between two pages.
import {
  breakByRule,
  breakToStartHere,
  type FullPage,
  type PageEndRule,
} from "@app/core/pagebreak";
import * as fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import {
  layOut,
  type MadeUpPage,
  type MadeUpPageSize,
  PARAGRAPH_END,
  PICTURE,
  PICTURE_HEIGHT,
} from "./test/made-up-browser.ts";

/** Shows a text as `engine.pages` will: the wish before the first layout, then the rule on one page after the other. */
function showPages(
  text: string,
  size: MadeUpPageSize,
  { startHere, rule }: { startHere?: number | undefined; rule?: PageEndRule },
): readonly MadeUpPage[] {
  const wish = breakToStartHere({ start: 0, end: text.length }, startHere);
  const breaks = wish === undefined ? [] : [wish];
  let pages = layOut(text, size, breaks);
  if (rule === undefined) return pages;
  let judged = 0;
  while (judged < pages.length) {
    const page = pages[judged];
    judged += 1;
    const breakAt = page?.isFull ? breakByRule(page, rule) : undefined;
    if (breakAt === undefined) continue;
    breaks.push(breakAt);
    pages = layOut(text, size, breaks);
  }
  return pages;
}

const inOneLine = (pages: readonly MadeUpPage[]): string => pages.map(({ text }) => text).join("|");

/** A made-up rule: a sentence that begins in one of the last two lines moves to the next page. Only "." ends one. */
function keepSentencesWhole(text: string): PageEndRule {
  return ({ rows, next }) => {
    const sentence = text.lastIndexOf(".", next - 1) + 1;
    return sentence >= (rows.at(-2)?.start ?? next) ? sentence : undefined;
  };
}

describe("start here", () => {
  // Three lines of two letters on a page.
  const size = { lettersInLine: 2, height: 3 };
  const TEXT = "abcdefghijklmnop";
  const PLAIN_FILL = "abcdef|ghijkl|mnop";

  it.each([
    { wish: "no wish", startHere: undefined, pages: PLAIN_FILL },
    { wish: "a letter in the middle of a line", startHere: 9, pages: "abcdef|ghi|jklmno|p" },
    { wish: "the first letter of a line", startHere: 10, pages: "abcdef|ghij|klmnop" },
    { wish: "a letter on the first page", startHere: 1, pages: "a|bcdefg|hijklm|nop" },
    { wish: "the last letter", startHere: 15, pages: "abcdef|ghijkl|mno|p" },
    { wish: "a letter with which a page begins anyway", startHere: 6, pages: PLAIN_FILL },
    { wish: "the first letter of all", startHere: 0, pages: PLAIN_FILL },
    { wish: "the end of the text", startHere: 16, pages: PLAIN_FILL },
  ])("$wish: $pages", ({ startHere, pages }) => {
    expect(inOneLine(showPages(TEXT, size, { startHere }))).toBe(pages);
  });

  it.each([
    { wish: "inside the piece", startHere: 15_200, breakAt: 15_200 },
    { wish: "its first letter", startHere: 15_000, breakAt: undefined },
    { wish: "in the piece before", startHere: 200, breakAt: undefined },
    { wish: "the first letter of the piece behind", startHere: 30_000, breakAt: undefined },
    { wish: "in a later piece", startHere: 45_000, breakAt: undefined },
  ])("in a piece of a chapter, $wish: $breakAt", ({ startHere, breakAt }) => {
    expect(breakToStartHere({ start: 15_000, end: 30_000 }, startHere)).toBe(breakAt);
  });
});

describe("a rule for the end of a page", () => {
  /** Nine lines of ten letters, each 20 high: a third of the page is three lines. */
  const PAGE: FullPage = {
    rows: Array.from({ length: 9 }, (_, i) => ({ start: 100 + i * 10, bottom: (i + 1) * 20 })),
    height: 180,
    next: 190,
  };

  it.each([
    { answer: "nothing", at: undefined, breakAt: undefined },
    { answer: "the beginning of the last line", at: 180, breakAt: 180 },
    { answer: "the middle of a line", at: 175, breakAt: 175 },
    { answer: "a third of the page stays", at: 130, breakAt: 130 },
    { answer: "a third stays, its last line in part", at: 121, breakAt: 121 },
    { answer: "less than a third stays", at: 120, breakAt: undefined },
    { answer: "nothing stays", at: 100, breakAt: undefined },
    { answer: "a letter of the page before", at: 50, breakAt: undefined },
    { answer: "the page ends there anyway", at: 190, breakAt: undefined },
    { answer: "a letter of the next page", at: 195, breakAt: undefined },
  ])("$answer: $breakAt", ({ at, breakAt }) => {
    expect(breakByRule(PAGE, () => at)).toBe(breakAt);
  });

  it("is given the page that it judges", () => {
    const rule = vi.fn<PageEndRule>();
    breakByRule(PAGE, rule);
    expect(rule).toHaveBeenCalledWith(PAGE);
  });

  it.each([
    { filled: 33, breakAt: undefined },
    { filled: 34, breakAt: 10 },
  ])("draws the line at a third: $filled of 100 filled gives $breakAt", ({ filled, breakAt }) => {
    const rows = [
      { start: 0, bottom: filled },
      { start: 10, bottom: 100 },
    ];
    expect(breakByRule({ rows, height: 100, next: 20 }, () => 10)).toBe(breakAt);
  });

  it("makes no empty page in a frame that is not shown, where everything measures 0", () => {
    const page = { rows: [{ start: 100, bottom: 0 }], height: 0, next: 120 };
    expect(breakByRule(page, () => 100)).toBeUndefined();
  });

  it("counts a picture as moving on with the text behind it", () => {
    const rows = [
      { start: 0, bottom: 20 },
      { start: 10, bottom: 100 }, // a picture
      { start: 10, bottom: 120 },
      { start: 20, bottom: 140 },
    ];
    expect(breakByRule({ rows, height: 180, next: 30 }, () => 10)).toBeUndefined();
  });

  it("counts the lowest row that stays, which beside a picture is not the last one", () => {
    const rows = [
      { start: 0, bottom: 90 }, // a picture with the text beside it
      { start: 0, bottom: 20 },
      { start: 10, bottom: 40 },
    ];
    expect(breakByRule({ rows, height: 180, next: 20 }, () => 10)).toBe(10);
  });

  // Four lines of three letters on a page. The rule is made up; wave 3 brings the real one. The last row shows a
  // limit of `breakByRule` that the engine has to know: without the rule there would be two full pages.
  it.each([
    ["a sentence moves that begins in the last two lines", "aaaaaaaa.|bbbbbbbbbbb.|c."],
    ["one that begins earlier is cut", "aaa.bbbbbbbb|bbbbb."],
    ["a page that ends with a sentence stays", "aaaaaaaaaaa.|bbb."],
    ["one that begins on the page before is cut too", "aaaaaaaaaaaa|aaaaaaaaaaaa|a."],
    ["one stays that would leave a single line", `aa.bbbbbb|${PICTURE}bb.`],
    ["what moves on can leave the last page nearly empty", "aaaaaaaa.|bbbbbbbbbbbb|bb."],
  ])("%s: %s", (_, pages) => {
    const text = pages.replaceAll("|", "");
    const rule = keepSentencesWhole(text);
    expect(inOneLine(showPages(text, { lettersInLine: 3, height: 4 }, { rule }))).toBe(pages);
  });
});

// When one fails: `fc.assert(property, { seed, path, endOnFailure: true })` with the two from the message.
describe("whatever is asked for", () => {
  const LONGEST = 60;
  const anyText = fc.string({
    unit: fc.constantFrom("a", "b", ".", PARAGRAPH_END, PICTURE),
    minLength: 1,
    maxLength: LONGEST,
  });
  const anySize = fc.record({
    lettersInLine: fc.integer({ min: 1, max: 6 }),
    height: fc.integer({ min: PICTURE_HEIGHT, max: 9 }),
  });
  /** Often an offset in the text, sometimes one outside, sometimes none. */
  const anyOffset = fc.option(fc.integer({ min: -2, max: LONGEST + 2 }), { nil: undefined });
  const anyRule: fc.Arbitrary<PageEndRule> = fc.func(anyOffset);

  it("no page is empty, and no text is lost or doubled", async () => {
    await fc.assert(
      fc.property(anyText, anySize, anyOffset, anyRule, (text, size, startHere, rule) => {
        const texts = showPages(text, size, { startHere, rule }).map((page) => page.text);
        expect(texts).not.toContain("");
        expect(texts.join("")).toBe(text);
      }),
    );
  });

  it("a page starts at the wish, and only the last page and the one before the wish are short", async () => {
    await fc.assert(
      fc.property(anyText, anySize, anyOffset, (text, size, startHere) => {
        const pages = showPages(text, size, { startHere });
        const isInText = startHere !== undefined && startHere >= 0 && startHere < text.length;
        const starts = [0, ...pages.map(({ next }) => next)];
        if (isInText) expect(starts).toContain(startHere);
        const short = pages.filter(({ isFull }) => !isFull).map(({ next }) => next);
        expect([startHere, text.length]).toEqual(expect.arrayContaining(short));
      }),
    );
  });

  it("no rule moves the wish, or shortens a page to less than a third", async () => {
    await fc.assert(
      fc.property(anyText, anySize, anyOffset, anyRule, (text, size, startHere, rule) => {
        const pages = showPages(text, size, { startHere, rule });
        const isInside = startHere !== undefined && startHere > 0 && startHere < text.length;
        if (isInside) expect(pages.map(({ next }) => next)).toContain(startHere);
        // Only the pages that the rule itself has ended: what it cannot see of the others stands in the card.
        const endedByRule = pages.filter(
          ({ isFull, next }) => !isFull && next !== startHere && next !== text.length,
        );
        for (const { rows, height } of endedByRule) {
          expect(rows.at(-1)?.bottom).toBeGreaterThanOrEqual(height / 3);
        }
      }),
    );
  });
});
