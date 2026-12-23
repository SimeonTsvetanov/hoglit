// How the speed of a reader is learned.
import type { Session } from "@app/core/contracts";
import { FIRST_WORDS_PER_MINUTE, learnSpeed, toRecord } from "@app/core/sessions";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  minutesLater,
  openBook,
  readStory,
  type StoryLine,
  turnTo,
} from "./test/made-up-sessions.ts";

function readFor(minutes: number, wordsPerMinute: number): Session {
  const { fields } = toRecord(openBook(minutesLater(0)));
  const seconds = minutes * 60;
  return {
    ...fields,
    activeSeconds: seconds,
    wordSeconds: seconds,
    words: minutes * wordsPerMinute,
  };
}

describe("the speed of a reader", () => {
  it("is one named value as long as nothing was read", () => {
    expect(FIRST_WORDS_PER_MINUTE).toBe(238);
    expect(learnSpeed([])).toBe(FIRST_WORDS_PER_MINUTE);
  });

  it("is half the reader's own after 10 minutes, and nearly all his own after 10 hours", () => {
    expect(learnSpeed([readFor(10, 138)])).toBe(188);
    expect(learnSpeed([readFor(600, 138)])).toBeCloseTo(139.6, 1);
  });

  it("is not slowed by minutes without words, idle or active", () => {
    const session = { ...readFor(10, 138), activeSeconds: 900, idleSeconds: 3_000 };
    expect(learnSpeed([session])).toBe(188);
  });

  it("is that of the pages, also when each session ends with a book left open", () => {
    // 20 pages of 120 words, half a minute each. Then five more minutes count as active, on a page that nobody turns.
    const pages = Array.from({ length: 20 }, (_, i): StoryLine => [
      minutesLater(-300 + (i + 1) / 2),
      turnTo(2, (i + 1) * 600),
    ]);
    const opened = [minutesLater(-300), turnTo(2, 0)] as const;
    const [stored] = readStory(minutesLater(-300), [opened, ...pages], minutesLater(-200));
    if (stored === undefined) throw new Error("A story always leaves a session.");
    expect(stored.fields).toMatchObject({ words: 2_400, wordSeconds: 600, activeSeconds: 900 });
    expect(learnSpeed(Array.from({ length: 200 }, () => stored.fields))).toBeCloseTo(240, 1);
  });

  it("is the same for a session that midnight has cut", () => {
    expect(learnSpeed([readFor(2, 300), readFor(18, 300)])).toBe(learnSpeed([readFor(20, 300)]));
  });

  it("hardly moves with a very short session", () => {
    expect(learnSpeed([readFor(0.05, 600)])).toBeCloseTo(FIRST_WORDS_PER_MINUTE, -1);
  });

  it.each([
    ["without a word, such as one page looked at", readFor(5, 0)],
    ["slower than 40 words a minute: the book only lay open", readFor(30, 39.9)],
    ["faster than 1,000 words a minute: nobody reads so", readFor(30, 1_000.1)],
    ["with words and no time", { ...readFor(1, 0), wordSeconds: 0, words: 500 }],
    ["without either", readFor(0, 0)],
    ["of listening", { ...readFor(30, 150), mode: "listen" } as const],
    [
      "read aloud, which has the speed of a voice",
      { ...readFor(30, 150), mode: "readaloud" } as const,
    ],
  ])("does not come from a session %s", (_what, session) => {
    expect(learnSpeed([session])).toBe(FIRST_WORDS_PER_MINUTE);
  });

  it.each([40, 1_000])("comes from a session at the limit, %i words a minute", (limit) => {
    expect(learnSpeed([readFor(10, limit)])).toBe((FIRST_WORDS_PER_MINUTE + limit) / 2);
  });

  it("lies between the slowest and the fastest of what was read, in whatever order", async () => {
    const anySession = fc
      .tuple(fc.integer({ min: 1, max: 600 }), fc.integer({ min: 0, max: 2_000 }))
      .map(([minutes, speed]) => readFor(minutes, speed));
    await fc.assert(
      fc.property(fc.array(anySession), (sessions) => {
        const speed = learnSpeed(sessions);
        const told = sessions
          .map(({ words, wordSeconds }) => (words * 60) / wordSeconds)
          .filter((one) => one >= 40 && one <= 1_000);
        const all = [FIRST_WORDS_PER_MINUTE, ...told];
        expect(speed).toBeGreaterThanOrEqual(Math.min(...all) - 1e-9);
        expect(speed).toBeLessThanOrEqual(Math.max(...all) + 1e-9);
        expect(learnSpeed(sessions.toReversed())).toBeCloseTo(speed, 9);
      }),
    );
  });
});
