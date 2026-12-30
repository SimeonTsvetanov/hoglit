// The rules of the player that only calculate: how far it goes back, and how times are written.
import { describe, expect, it } from "vitest";
import { secondsToGoBack } from "./go-back-a-little.ts";
import { writeDuration } from "./write-time.ts";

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
