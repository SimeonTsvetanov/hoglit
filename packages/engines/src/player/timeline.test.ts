// Where a second of a recording lies.
import type { Recording } from "@app/core/contracts";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clampSecond, findChapter, findPart, startOfPart, timeChapters } from "./timeline.ts";

const recordingOf = (
  lengths: readonly number[],
  chapters: Recording["chapters"] = [],
): Recording => ({
  seconds: lengths.reduce((sum, seconds) => sum + seconds, 0),
  chapters,
  parts: lengths.map((seconds) => ({ from: 0, to: 1, mediaType: "audio/mpeg", seconds })),
});

describe("a second of a recording", () => {
  it.each([
    [0, { part: 0, seconds: 0 }],
    [59.5, { part: 0, seconds: 59.5 }],
    [60, { part: 1, seconds: 0 }],
    [90, { part: 1, seconds: 30 }],
    [-5, { part: 0, seconds: 0 }],
    [NaN, { part: 0, seconds: 0 }],
    [1000, { part: 1, seconds: 40 }],
  ])("%d lies in %o", (at, place) => {
    expect(findPart(recordingOf([60, 40]), at)).toEqual(place);
  });

  it("where a part begins lies in that part, however crooked the numbers are", async () => {
    const length = fc.double({ min: 0.1, max: 10_000, noNaN: true });
    await fc.assert(
      fc.property(fc.array(length, { minLength: 1, maxLength: 60 }), (lengths) => {
        const recording = recordingOf(lengths);
        for (const part of lengths.keys()) {
          expect(findPart(recording, startOfPart(recording, part))).toEqual({ part, seconds: 0 });
        }
      }),
    );
  });

  it("stays inside", () => {
    expect([-1, 7, 200].map((at) => clampSecond({ seconds: 100 }, at))).toEqual([0, 7, 100]);
  });
});

describe("the chapters", () => {
  it("have ends, and leave nothing out before the first or behind the last", () => {
    const recording = recordingOf(
      [100],
      [
        { title: "One", startsAt: 4 },
        { title: "Two", startsAt: 50 },
      ],
    );
    const chapters = timeChapters(recording);
    expect(chapters).toEqual([
      { title: "One", number: 0, startsAt: 0, endsAt: 50 },
      { title: "Two", number: 1, startsAt: 50, endsAt: 100 },
    ]);
    expect([0, 49.9, 50, 100].map((at) => findChapter(chapters, at).title)).toEqual([
      "One",
      "One",
      "Two",
      "Two",
    ]);
  });

  it("begin a hair before their second, because a browser rounds the place it was sent to", () => {
    const startsAt = 4_410_001 / 44_100;
    const chapters = timeChapters(
      recordingOf(
        [200],
        [
          { title: "One", startsAt: 0 },
          { title: "Two", startsAt },
        ],
      ),
    );
    expect(findChapter(chapters, Math.floor(startsAt * 1e6) / 1e6).title).toBe("Two");
    expect(findChapter(chapters, startsAt - 0.01).title).toBe("One");
  });

  it("of a recording that names none are one", () => {
    expect(timeChapters(recordingOf([30]))).toEqual([
      { title: "", number: 0, startsAt: 0, endsAt: 30 },
    ]);
  });
});
