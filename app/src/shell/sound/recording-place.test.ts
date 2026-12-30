// A second of a recording: as a place that is kept, and as a listener reads it.
import { expect, it } from "vitest";
import { placeInRecording } from "./recording-place.ts";
import { writeClock } from "./write-clock.ts";

const CHAPTER = { title: "", number: 1, startsAt: 100, endsAt: 300 };

it("says the chapter, the second and how far the chapter is", () => {
  expect(placeInRecording(CHAPTER, 150.7)).toMatchObject({
    chapter: 1,
    secondsBefore: 150,
    progress: expect.closeTo(0.2535) as number,
  });
});

it("is at the beginning of a chapter that has no length", () => {
  expect(placeInRecording({ ...CHAPTER, endsAt: 100 }, 100).progress).toBe(0);
});

it.each([
  [0, "0:00"],
  [75.9, "1:15"],
  [3675, "1:01:15"],
  [-1, "0:00"],
])("%d seconds stand as %s", (seconds, text) => {
  expect(writeClock(seconds)).toBe(text);
});
