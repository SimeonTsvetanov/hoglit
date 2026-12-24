// Which chapters were read, as stories. Each page has 200 words, so 12 seconds are the least in which one can be read, and the
// chapters begin on the pages 0, 3 and 6. The end of the book has a file of its own, what-was-read.end.test.ts.
import type { Locator, Outline } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { pageStart } from "./test/made-up-reader.ts";
import { tellStory, type Turn, turns, turnThrough, withWords } from "./test/made-up-story.ts";
import { jumpTo, readFrom, type ReadSoFar } from "./what-was-read.ts";

/** What happened, and the pages that came when the end of a chapter was told. */
type Row = readonly [what: string, ends: readonly number[], ReadSoFar, readonly Turn[]];

describe("a chapter", () => {
  const from = (page: number): ReadSoFar => readFrom(pageStart(page));
  const jump = (page: number): ReadSoFar => jumpTo(pageStart(page));

  it.each<Row>([
    ["is read when its pages were", [3, 6], from(0), turnThrough(0, 9, 30)],
    ["is not read when all pages are skipped", [], from(0), turnThrough(0, 9, 1)],
    ["is read also when its middle was skipped", [3], from(0), turns([30, 1], [1, 2], [30, 3])],
    ["is not read when its end was skipped", [], from(0), turns([30, 1], [1, 2], [1, 3])],
    [
      "ends once, also when somebody looks back over its end",
      [3],
      from(1),
      turns([30, 2], [30, 3], [2, 2], [30, 3], [30, 4]),
    ],
    [
      "is read when somebody looks back two pages from its last one",
      [6],
      from(4),
      turns([30, 5], [30, 4], [2, 3], [2, 4], [2, 5], [2, 6]),
    ],
    [
      "is read after a look ahead and the way back",
      [3],
      from(0),
      turns([30, 1], [1, 2], [1, 3], [1, 2], [1, 1], [30, 2], [30, 3]),
    ],
    ["is read from where a jump has led", [6], jump(3), turnThrough(3, 6, 30)],
    ["is read when a jump has led too far", [3], jump(3), turns([1, 2], [30, 3])],
    ["is not read when a jump is followed by turns alone", [], jump(3), turnThrough(3, 6, 1)],
  ])("%s", (_what, ends, begin, story) => {
    expect(tellStory(begin, story).ends).toEqual(ends);
  });

  it.each<Row>([
    ["is read when the next page is", [4], from(2), turns([1, 3], [30, 4], [30, 5])],
    ["is not read when the next page is skipped", [], from(2), turns([1, 3], [1, 4], [30, 5])],
    [
      "that was read before does not end again after a look back",
      [],
      from(3),
      turns([1, 2], [30, 3], [30, 4]),
    ],
  ])("at whose end the book was opened %s", (_what, ends, begin, story) => {
    expect(tellStory(begin, story).ends).toEqual(ends);
  });

  it("is never read in a book whose text nobody has counted", () => {
    const { ends } = tellStory(from(0), turnThrough(0, 9, 30), { outline: "nothing" });
    expect(ends).toEqual([]);
  });

  it("is judged by all its short pages together: here they are skipped", () => {
    const story = [...turnThrough(0, 2, 30), ...turnThrough(2, 6, 0.5)];
    expect(tellStory(from(0), story, { outline: withWords(30) }).ends).toEqual([3]);
  });

  it("is judged by all its short pages together: here they are read", () => {
    const story = turns([4, 2], [1, 3]);
    expect(tellStory(from(1), story, { outline: withWords(40) }).ends).toEqual([3]);
  });
});

describe("a chapter whose last page holds ten words", () => {
  /** Ten chapters of two pages: the first with 200 words, the second with 10. */
  const outline: Outline = {
    countingRule: 1,
    chapters: Array.from({ length: 10 }, () => ({ characters: 105, words: 210 })),
    contents: Array.from({ length: 10 }, (_, chapter) => ({
      title: "x",
      depth: 0,
      chapter,
      charactersBefore: 0,
    })),
  };
  const placeOf = (page: number): Locator => ({
    ...pageStart(page % 2),
    chapter: Math.floor(page / 2),
  });
  const from = (page: number): ReadSoFar => readFrom(placeOf(page));

  it.each<Row>([
    ["is not read when ten are skipped", [], from(0), turnThrough(0, 19, 1)],
    ["is read when the page before was", [2], from(0), turns([30, 1], [1, 2])],
    ["is read from there on, with the next page", [3], from(1), turnThrough(1, 3, 30)],
    ["is read from a jump there on", [3], jumpTo(placeOf(1)), turnThrough(1, 3, 30)],
    [
      "is not read when two are skipped and the next one is read",
      [],
      from(0),
      [...turnThrough(0, 4, 1), ...turnThrough(4, 5, 30)],
    ],
  ])("%s", (_what, ends, begin, story) => {
    expect(tellStory(begin, story, { outline, placeOf }).ends).toEqual(ends);
  });
});
