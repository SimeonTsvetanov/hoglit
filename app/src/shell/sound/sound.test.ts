import { describe, expect, it } from "vitest";
import { countSleep, secondsToSleep, sleepAfter, volumeBefore } from "./sleep-timer.ts";
import { writeSpeed } from "./write-speed.ts";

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

it("a speed is written with the comma of the language", () => {
  expect([writeSpeed(1.25, "en"), writeSpeed(1.25, "bg")]).toEqual(["1.25×", "1,25×"]);
});
