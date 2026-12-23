// Which words count as read, as tables: how long a page was open, where the reader went from it, and the words that are
// stored. The outline of the tests has 100 words for each 500 characters.
import { describe, expect, it } from "vitest";
import {
  HIDE,
  jumpTo,
  minutesLater,
  placeAt,
  readStory,
  type StoryLine,
  TOUCH,
  turnTo,
} from "./test/made-up-sessions.ts";

/** The evening of the story, long before midnight. */
const evening = (minutes: number) => minutesLater(minutes - 180);

describe("the words that were read", () => {
  /** Returns the words of a session in which one page of the outline was shown for so many seconds. */
  const wordsAfter = (seconds: number, seen = turnTo(1, 0)) =>
    readStory(evening(0), [[evening(seconds / 60), seen]], evening(9))[0]?.fields.words;

  it.each([
    ["200 words in a minute", wordsAfter(60), 200],
    ["200 words in 12 seconds, 1,000 a minute", wordsAfter(12), 200],
    ["a moment less: the page was skipped", wordsAfter(11.9), 0],
    ["a jump, however long the page before it was open", wordsAfter(290, jumpTo(2, 0)), 0],
    [
      "a book whose text is not counted yet",
      wordsAfter(60, { kind: "turn", to: placeAt(1, 0), outline: undefined }),
      0,
    ],
    ["a place that the outline does not have", wordsAfter(60, turnTo(7, 0)), 0],
  ])("are for %s", (_what, words, expected) => {
    expect(words).toBe(expected);
  });

  it("are none for ten pages that were turned within a few seconds, and all for the page read after them", () => {
    const flips = Array.from({ length: 10 }, (_, i): StoryLine => [
      evening((i + 1) / 60),
      turnTo(2, i * 500),
    ]);
    const story = [...flips, [evening(2), turnTo(2, 5_000)] as const];
    expect(readStory(evening(0), story, evening(3))[0]?.fields).toMatchObject({
      words: 100,
      wordSeconds: 110, // without the ten seconds of the flipping
      to: placeAt(2, 5_000),
    });
  });

  it("are none on the way back, and count again when the page is read again", () => {
    const story = [
      [evening(1), turnTo(1, 0)],
      [evening(2), turnTo(0, 0)],
      [evening(3), turnTo(1, 0)],
    ] as const;
    expect(readStory(evening(0), story, evening(4))[0]?.fields.words).toBe(400);
  });
});

describe("the time on a page", () => {
  it.each<[string, words: number, readonly StoryLine[]]>([
    [
      "a jump: what was jumped over is not read with the next page",
      100,
      [
        [evening(1), jumpTo(1, 0)],
        [evening(2), turnTo(1, 500)],
      ],
    ],
    [
      "a jump: the time before it does not help the new page",
      0,
      [
        [evening(4), jumpTo(1, 0)],
        [evening(4.02), turnTo(1, 1_000)],
      ],
    ],
    [
      "a touch, which leaves it as it is",
      100,
      [
        [evening(1), TOUCH],
        [evening(1 + 1 / 60), turnTo(0, 500)],
      ],
    ],
    [
      "a hidden page, which leaves it as it is",
      100,
      [
        [evening(1), HIDE],
        [evening(2), TOUCH],
        [evening(2 + 1 / 60), turnTo(0, 500)],
      ],
    ],
    [
      "half an hour with the page hidden, which is no time on it",
      0,
      [
        [evening(1 / 60), HIDE],
        [evening(30), turnTo(0, 1_000)],
      ],
    ],
    [
      "a look at the page before, which takes nothing from it",
      200,
      [
        [evening(1), turnTo(0, 500)],
        [evening(1.9), turnTo(0, 0)],
        [evening(1.95), turnTo(0, 500)],
        [evening(2), turnTo(1, 0)],
      ],
    ],
    [
      "a look at a footnote, which takes nothing from it",
      200,
      [
        [evening(1), turnTo(0, 500)],
        [evening(1.9), jumpTo(2, 49_000)],
        [evening(1.95), jumpTo(0, 500)],
        [evening(2), turnTo(1, 0)],
      ],
    ],
    [
      "a jump to the beginning of another chapter, which is not the page that was left",
      0,
      [
        [evening(4), jumpTo(2, 49_000)],
        [evening(4.01), jumpTo(1, 0)],
        [evening(4.02), turnTo(1, 1_000)],
      ],
    ],
    [
      "a jump to the page that is open already, which takes nothing from it",
      200,
      [
        [evening(1), turnTo(0, 500)],
        [evening(2), jumpTo(0, 500)],
        [evening(2.02), turnTo(1, 0)],
      ],
    ],
    [
      "a page that has counted already: flipping back and forth counts it once",
      100,
      [
        [evening(1), turnTo(0, 500)],
        [evening(1.01), turnTo(0, 0)],
        [evening(1.02), turnTo(0, 500)],
        [evening(1.03), turnTo(0, 0)],
        [evening(1.04), turnTo(0, 500)],
      ],
    ],
  ])("after %s", (_what, words, story) => {
    const [stored] = readStory(evening(0), story, evening(31));
    expect(stored?.fields.words).toBe(words);
    expect(stored?.fields.to).toEqual(story.map(([, seen]) => "to" in seen && seen.to).at(-1));
  });
});
