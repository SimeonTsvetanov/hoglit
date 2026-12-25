// The rules of the player that only calculate: how far it goes back, and how times are written.
import { describe, expect, it } from "vitest";
import { secondsToGoBack } from "./go-back-a-little.ts";
import { placeAt } from "./recording-place.ts";
import { writeClock, writeDuration } from "./write-time.ts";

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
