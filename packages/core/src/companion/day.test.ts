// How the hedgehog feels about the reading of a day.
import { describe, expect, it } from "vitest";
import { GOALS, moodOf, USUAL_GOAL } from "./day.ts";

const lately = { minutesToday: 0, goal: USUAL_GOAL, daysSinceBook: 1 };

describe("moodOf", () => {
  it.each([
    [undefined, "lively"],
    [0, "lively"],
    [2, "lively"],
    [3, "hungry"],
    [4, "hungry"],
    [5, "asleep"],
    [6, "asleep"],
    [7, "curled"],
    [4_000, "curled"],
  ])("with the last book %s days ago is %s", (daysSinceBook, mood) => {
    expect(moodOf({ ...lately, daysSinceBook })).toBe(mood);
  });

  it("is proud from the minute in which the goal is reached, whatever was before", () => {
    expect(moodOf({ minutesToday: 29, goal: 30, daysSinceBook: 0 })).toBe("lively");
    expect(moodOf({ minutesToday: 30, goal: 30, daysSinceBook: 0 })).toBe("proud");
  });
});

it("offers the usual goal", () => {
  expect(USUAL_GOAL % GOALS.step).toBe(0);
  expect(USUAL_GOAL).toBeGreaterThanOrEqual(GOALS.least);
  expect(USUAL_GOAL).toBeLessThanOrEqual(GOALS.most);
});
