// Whether a book was read to its end, as stories. Each page has 200 words, so 12 seconds are the least in which one can be
// read. The chapters have a file of their own, what-was-read.chapters.test.ts.
import type { Outline } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { entriesAt, LAST_PAGE, OUTLINE, pageStart } from "./test/made-up-reader.ts";
import {
  type StoryOptions,
  tellStory,
  type Turn,
  turns,
  turnThrough,
  withWords,
} from "./test/made-up-story.ts";
import { jumpTo, readFrom, type ReadSoFar } from "./what-was-read.ts";

const from = (page: number): ReadSoFar => readFrom(pageStart(page));
const jump = (page: number): ReadSoFar => jumpTo(pageStart(page));

/** What happened, and how many seconds the last page is open then. */
type Row = readonly [what: string, ReadSoFar, readonly Turn[], lastSeconds: number];

describe("the end of the book", () => {
  it.each<Row>([
    ["by reading, whatever the last page holds", from(7), turnThrough(7, 9, 30), 0],
    ["by reading on from where a jump has led", jump(8), turns([30, 9]), 0],
    ["when the book opens on its last page, and that is read", from(LAST_PAGE), [], 12],
    ["so also after a look back", from(LAST_PAGE), turns([1, 8], [1, 9]), 12],
    ["with the last page, when the one before was read yesterday", from(8), turns([1, 9]), 12],
    [
      "after a look ahead to it and the way back",
      from(7),
      turns([1, 8], [1, 9], [1, 8], [1, 7], [30, 8], [30, 9]),
      0,
    ],
    [
      "after a look back of two pages, from a page that was read",
      from(7),
      turns([30, 8], [30, 7], [2, 6], [2, 7], [2, 8], [2, 9]),
      0,
    ],
    [
      "after two looks back from such a page",
      from(7),
      turns([30, 8], [30, 7], [2, 6], [2, 7], [2, 8], [2, 7], [2, 6], [2, 7], [2, 8], [2, 9]),
      0,
    ],
    [
      "after such a look back from the page where the book was opened",
      from(8),
      turns([30, 7], [2, 6], [2, 7], [2, 8], [2, 9]),
      0,
    ],
  ])("is reached %s", (_what, begin, story, lastSeconds) => {
    expect(tellStory(begin, story, { lastSeconds }).isRead).toBe(true);
  });

  it.each<Row>([
    ["by skipping, also when the last page is read", from(0), turnThrough(0, 9, 1), 60],
    ["by a jump, however long the last page is open", jump(LAST_PAGE), [], 290],
    ["by a jump and a look back", jump(LAST_PAGE), turns([1, 8], [1, 9]), 60],
    ["when a book that opens on its last page is only looked at", from(LAST_PAGE), [], 11],
    ["by one page turned at once, without the last one", from(8), turns([1, 9]), 11],
    ["by a second page turned at once", from(7), turns([1, 8], [1, 9]), 60],
    [
      "by a page turned at once, however long a look back was before it",
      from(7),
      turns([30, 8], [1, 7], [30, 6], [30, 7], [1, 8], [1, 9]),
      60,
    ],
    [
      "by a page whose time before a look back would be counted twice",
      from(7),
      turns([30, 8], [7, 7], [1, 8], [8, 9]),
      60,
    ],
  ])("is not reached %s", (_what, begin, story, lastSeconds) => {
    expect(tellStory(begin, story, { lastSeconds }).isRead).toBe(false);
  });

  it("counts the time on the short pages before the last one", () => {
    const options = { outline: withWords(30), lastSeconds: 0.1 };
    expect(tellStory(from(8), turns([5, 9]), options).isRead).toBe(true);
  });

  it("needs the time for the whole last page, also when a chapter begins on it", () => {
    const outline = { ...OUTLINE, contents: entriesAt(0, 300, 600, 910) };
    expect(tellStory(from(LAST_PAGE), [], { outline, lastSeconds: 5 }).isRead).toBe(false);
  });
});

describe("the end of a book in which no word tells who reads and who skips", () => {
  const BOOKS: readonly [string, NonNullable<StoryOptions["outline"]>][] = [
    ["that nobody has counted", "nothing"],
    ["of pictures", withWords(0)],
    ["of 40 words", withWords(4)],
  ];

  it.each(BOOKS)("is reached by turning alone in one %s", (_what, outline) => {
    expect(tellStory(from(0), turnThrough(0, 9, 1), { outline }).isRead).toBe(true);
  });

  it.each(BOOKS)("is reached by turning on from a jump in one %s", (_what, outline) => {
    expect(tellStory(jump(1), turnThrough(1, 9, 30), { outline }).isRead).toBe(true);
  });

  it.each(BOOKS)("is not reached by a jump alone in one %s", (_what, outline) => {
    expect(tellStory(jump(LAST_PAGE), [], { outline, lastSeconds: 60 }).isRead).toBe(false);
  });

  it.each(BOOKS)("is not reached by a tap at the end after a jump in one %s", (_what, outline) => {
    const options = { outline, lastSeconds: 60 };
    expect(tellStory(jump(LAST_PAGE), turns([60, LAST_PAGE]), options).isRead).toBe(false);
  });
});

describe("a book that opens on a last page with next to no words", () => {
  const sixWords: Outline = { ...OUTLINE, chapters: [{ characters: 903, words: 1_806 }] };
  it.each([
    ["six words", sixWords],
    ["no counted words", "nothing" as const],
  ])("is not read when it is closed at once: %s", (_what, outline) => {
    expect(tellStory(from(LAST_PAGE), [], { outline, lastSeconds: 1 }).isRead).toBe(false);
    expect(tellStory(from(LAST_PAGE), [], { outline, lastSeconds: 3 }).isRead).toBe(true);
  });
});
