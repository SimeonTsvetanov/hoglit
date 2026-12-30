// The days that the widget shows while nobody opens the app.
import { expect, it } from "vitest";
import { recordsOf } from "../test/made-up-reading.ts";
import { listDaysAhead } from "./days-ahead.ts";

const inShort = (records: Parameters<typeof listDaysAhead>[0]) => {
  const first = Date.parse(records.today);
  return listDaysAhead(records, 30).map(({ from, minutes, mood }) => [
    (Date.parse(from) - first) / 86_400_000,
    minutes,
    mood,
  ]);
};

it("tells today, the empty bar of tomorrow, and how the hedgehog begins to miss a book", () => {
  expect(inShort(recordsOf([{ minutes: 30 }]))).toEqual([
    [0, 30, "proud"],
    [1, 0, "lively"],
    [3, 0, "hungry"],
    [5, 0, "asleep"],
    [7, 0, "curled"],
  ]);
});

it("goes on from where it is when the last book was days ago", () => {
  expect(inShort(recordsOf([{ minutes: 30, daysAgo: 4 }]))).toEqual([
    [0, 0, "hungry"],
    [1, 0, "asleep"],
    [3, 0, "curled"],
  ]);
});

it("has one day for a new reader: nothing is held against anybody", () => {
  expect(inShort(recordsOf([]))).toEqual([[0, 0, "lively"]]);
});
