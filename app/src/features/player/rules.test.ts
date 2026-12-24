// The rules of the player that only calculate: how far it goes back, when it falls silent, and how times are written.
import { describe, expect, it } from "vitest";
import { secondsToGoBack } from "./go-back-a-little.ts";
import { placeAt } from "./recording-place.ts";
import { countSleep, secondsToSleep, sleepAfter, volumeBefore } from "./sleep-timer.ts";
import { writeClock, writeDuration, writeSpeed } from "./write-time.ts";

const MINUTE_MS = 60_000;

it.each([
  ["a moment", 0, 0],
  ["a clock that was set back", -5 * MINUTE_MS, 0],
  ["a minute", MINUTE_MS, 5],
  ["an hour", 60 * MINUTE_MS, 15],
  ["a day", 24 * 60 * MINUTE_MS, 30],
])("after %s the recording goes back by so much", (_, pauseMs, seconds) => {
  expect(secondsToGoBack(pauseMs)).toBe(seconds);
});

describe("the sleep timer", () => {
  it("counts minutes down to nothing and never below", () => {
    const timer = sleepAfter(5);
    expect(secondsToSleep(countSleep(timer, 100), 9999)).toBe(200);
    expect(secondsToSleep(countSleep(timer, 1000), 9999)).toBe(0);
  });

  it("waits for the end of the chapter, however far that is", () => {
    const timer = countSleep({ until: "chapterEnd" }, 100);
    expect(secondsToSleep(timer, 42)).toBe(42);
  });

  it("lets the sound fade over the last ten seconds", () => {
    expect([60, 10, 5, 0].map(volumeBefore)).toEqual([1, 1, 0.5, 0]);
  });
});

describe("a time", () => {
  it.each([
    [0, "0:00"],
    [75.9, "1:15"],
    [3675, "1:01:15"],
    [-1, "0:00"],
  ])("of %d seconds stands as %s", (seconds, text) => {
    expect(writeClock(seconds)).toBe(text);
  });

  it("is written in words as the language does", () => {
    const write = (seconds: number, language: string) =>
      writeDuration(seconds, { language, unitDisplay: "long" });
    expect([0, 1, 61, 3600, 7500].map((seconds) => write(seconds, "en"))).toEqual([
      "0 seconds",
      "1 second",
      "1 minute",
      "1 hour",
      "2 hours 5 minutes",
    ]);
    expect(write(7500, "bg")).toBe("2 часа 5 минути");
  });

  it("is a speed with the comma of the language", () => {
    expect([writeSpeed(1.25, "en"), writeSpeed(1.25, "bg")]).toEqual(["1.25×", "1,25×"]);
  });
});

it("a place says the chapter, the second and how far the chapter is", () => {
  const chapters = [
    { title: "", number: 0, startsAt: 0, endsAt: 100 },
    { title: "", number: 1, startsAt: 100, endsAt: 300 },
  ];
  expect(placeAt(chapters, 150.7)).toMatchObject({
    chapter: 1,
    secondsBefore: 150,
    progress: expect.closeTo(0.2535) as number,
  });
});
