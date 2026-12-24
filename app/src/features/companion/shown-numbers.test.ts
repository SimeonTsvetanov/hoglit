// Which numbers a reader sees.
import { describe, expect, it } from "vitest";
import { chooseNumbers } from "./shown-numbers.ts";
import { type MadeUpReading, recordsOf } from "./test/made-up-reading.ts";

/** The first and the other numbers, each as its label and its amount. */
function shownTo(readings: readonly MadeUpReading[]) {
  const { first, more } = chooseNumbers(recordsOf(readings));
  const [atOnce, onDemand] = [first, more].map((lines) =>
    lines.map(({ label, amount }) => [label.replace("numbers.", ""), amount]),
  );
  return { atOnce, onDemand };
}

describe("the numbers of a reader", () => {
  it("are none before the first minute", () => {
    expect(shownTo([])).toEqual({ atOnce: [], onDemand: [] });
    expect(shownTo([{ minutes: 0.5 }])).toEqual({ atOnce: [], onDemand: [] });
  });

  it("say on the first day only what is no repetition", () => {
    expect(shownTo([{ minutes: 12, words: 2_500 }])).toEqual({
      atOnce: [
        ["today", 720],
        ["days", 1],
        ["pages", 10],
      ],
      onDemand: [
        ["started", 1],
        ["hour", 20],
      ],
    });
  });

  it("are all there after some weeks", () => {
    const days = [0, 1, 2, 9, 10, 11, 12].map((daysAgo) => ({ minutes: 20, daysAgo }));
    expect(shownTo([...days, { minutes: 90, daysAgo: 30 }])).toEqual({
      atOnce: [
        ["today", 1_200],
        ["week", 3_600],
        ["row", 3],
        ["days", 8],
        ["total", 13_800],
        ["bestDay", 5_400],
      ],
      onDemand: [
        ["longestRow", 4],
        ["started", 1],
        ["hour", 20],
      ],
    });
  });

  it("do not mention a row of days that has ended, nor a day without reading", () => {
    const { atOnce } = shownTo([
      { minutes: 20, daysAgo: 8 },
      { minutes: 20, daysAgo: 9 },
    ]);
    expect(atOnce).toEqual([
      ["days", 2],
      ["total", 2_400],
      ["bestDay", 1_200],
    ]);
  });
});
