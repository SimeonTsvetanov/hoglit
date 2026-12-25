import { yearSealsOf } from "@app/core/rewards";
import { expect, it } from "vitest";
import { readFor, recordsWith } from "@app/core/metrics/kit";

/** Returns a reading on the first `count` days of a year, counted in months of 28 days. */
const daysIn = (year: number, count: number) =>
  Array.from({ length: count }, (_, at) => {
    const month = String(Math.floor(at / 28) + 1).padStart(2, "0");
    const day = `${String(year)}-${month}-${String((at % 28) + 1).padStart(2, "0")}`;
    return readFor(20, { id: day, day });
  });

it("gives every year a seal of its own, the newest first", () => {
  const sessions = [...daysIn(2024, 250), ...daysIn(2025, 49)];
  expect(yearSealsOf(recordsWith({ sessions }))).toEqual([
    { year: "2026", days: 0, metal: undefined, next: { metal: "bronze", days: 50 } },
    { year: "2025", days: 49, metal: undefined, next: { metal: "bronze", days: 50 } },
    { year: "2024", days: 250, metal: "gold", next: undefined },
  ]);
});

it("grows from bronze over silver to gold", () => {
  const metalAt = (days: number) =>
    yearSealsOf(recordsWith({ sessions: daysIn(2026, days) }))[0]?.metal;
  expect([50, 149, 150, 249, 250].map(metalAt)).toEqual([
    "bronze",
    "bronze",
    "silver",
    "silver",
    "gold",
  ]);
});
