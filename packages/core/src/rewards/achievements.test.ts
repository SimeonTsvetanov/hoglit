// What each number counts, for readers whose days can be counted by hand.
import { type Achievement, achievementsOf, earnedBy, finishedBooks } from "@app/core/rewards";
import type { Session, Stored } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { finished, MIDNIGHT, readFor, recordsWith } from "@app/core/metrics/kit";

const HOUR = 3_600;

/** Returns a session in which every page was really turned. */
function turned(minutes: number, other: Partial<Stored<Session>> = {}): Stored<Session> {
  return readFor(minutes, { words: minutes * 200, wordSeconds: minutes * 60, ...other });
}

/** Returns twenty minutes on each of these days. */
const onDays = (...days: readonly string[]): readonly Stored<Session>[] =>
  days.map((day) => turned(20, { id: day, day }));

/** Returns the days of a month from the first to the last given. */
const daysOf = (month: string, last: number): readonly string[] =>
  Array.from({ length: last }, (_, at) => `${month}-${String(at + 1).padStart(2, "0")}`);

const of = (sessions: readonly Stored<Session>[], number: Achievement): number =>
  achievementsOf(recordsWith({ sessions }))[number];

it("is nothing at all for somebody who has not read yet", () => {
  expect(new Set(Object.values(achievementsOf(recordsWith())))).toEqual(new Set([0]));
  expect(earnedBy(achievementsOf(recordsWith()))).toEqual([]);
});

describe("the five hours of one day", () => {
  it("come together from reading and listening, in several sittings", () => {
    const sessions = [
      turned(120),
      turned(60, { id: "later" }),
      readFor(120, { id: "heard", mode: "listen", audioSeconds: 7_200, playbackSpeed: 1 }),
    ];
    expect(of(sessions, "bestDaySeconds")).toBe(5 * HOUR);
    expect(earnedBy(achievementsOf(recordsWith({ sessions })))).toContain("day-300");
  });

  it("do not come from an app that lies open on one page", () => {
    const touchedNowAndThen = readFor(300, { words: 0, wordSeconds: 0 });
    expect(of([touchedNowAndThen], "bestDaySeconds")).toBe(0);
    const oneTurnedPage = readFor(300, { words: 250, wordSeconds: 80 });
    expect(of([oneTurnedPage], "bestDaySeconds")).toBe(80);
    expect(of([oneTurnedPage], "allSeconds")).toBe(80);
  });

  it("come from a book of pictures too, in which the place moves and no word is counted", () => {
    const { from } = readFor(1);
    const pictures = readFor(300, { to: { ...from, chapter: 12 } });
    expect(of([pictures], "bestDaySeconds")).toBe(5 * HOUR);
  });

  it("are not added up over two days", () => {
    const sessions = [turned(200), turned(200, { id: "other", day: "2026-12-22" })];
    expect(of(sessions, "bestDaySeconds")).toBe(200 * 60);
  });
});

it("one sitting goes on after midnight", () => {
  const sessions = [
    turned(60, { id: "before", day: "2026-12-22" }),
    turned(40, { id: "after", continues: "before" }),
  ];
  expect(of(sessions, "longestSittingSeconds")).toBe(100 * 60);
});

it("weeks begin on Monday, and a weekend has two days", () => {
  // 2026-11-30 is a Monday.
  const week = ["2026-11-30", ...daysOf("2026-12", 6)];
  expect(of(onDays(...week), "fullWeeks")).toBe(1);
  expect(of(onDays(...week), "fullWeekends")).toBe(1);
  expect(of(onDays(...daysOf("2026-12", 7)), "fullWeeks")).toBe(0);
  expect(of(onDays("2026-12-05", "2026-12-13"), "fullWeekends")).toBe(0);
});

it("a whole month has all its days, a short one too", () => {
  expect(of(onDays(...daysOf("2026-02", 28)), "wholeMonths")).toBe(1);
  expect(of(onDays(...daysOf("2028-02", 28)), "wholeMonths")).toBe(0);
  expect(of(onDays(...daysOf("2028-02", 28)), "bestMonthDays")).toBe(28);
});

it.each<[string, Achievement, number]>([
  ["07:59", "earlyDays", 1],
  ["08:00", "earlyDays", 0],
  ["03:59", "earlyDays", 0],
  ["12:00", "noonDays", 1],
  ["14:00", "noonDays", 0],
  ["22:00", "lateDays", 1],
  ["01:59", "lateDays", 1],
  ["02:00", "lateDays", 0],
])("a sitting that begins at %s counts in %s: %i", (time, number, days) => {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  const startedAt = MIDNIGHT + (hour * 60 + minute) * 60_000;
  expect(of([turned(10, { startedAt })], number)).toBe(days);
  expect(of([turned(4, { startedAt })], number)).toBe(0); // too short
});

it.each<[string, Achievement]>([
  ["2027-01-01", "newYearDays"],
  ["2028-02-29", "leapDays"],
  ["2027-04-02", "childrensBookDays"],
  ["2027-04-23", "worldBookDays"],
  ["2027-05-24", "lettersDays"],
  ["2027-06-21", "midsummerDays"],
  ["2026-12-24", "christmasDays"],
])("%s is a day of its own", (day, number) => {
  expect(of(onDays(day), number)).toBe(1);
  expect(of(onDays("2026-12-23"), number)).toBe(0);
});

it("a year together is over on the same day of the next year", () => {
  expect(of(onDays("2026-12-23", "2027-12-22"), "yearsTogether")).toBe(0);
  expect(of(onDays("2026-12-23", "2027-12-23"), "yearsTogether")).toBe(1);
  expect(of(onDays("2026-12-23", "2036-12-23"), "yearsTogether")).toBe(10);
});

it("a season needs ten days, and December belongs to the winter of January", () => {
  const winter = onDays(...daysOf("2026-12", 5), ...daysOf("2027-01", 5));
  expect(of(winter, "seasons")).toBe(1);
  expect(of([...winter, ...onDays(...daysOf("2027-03", 9))], "seasons")).toBe(1);
});

it("a day with both ways has reading and listening", () => {
  const heard = readFor(5, { id: "heard", mode: "listen" });
  expect(of([turned(5), heard], "daysReadAndHeard")).toBe(1);
  expect(of([turned(5), { ...heard, day: "2026-12-22" }], "daysReadAndHeard")).toBe(0);
  expect(of([heard], "listenedSeconds")).toBe(300);
});

describe("finished books", () => {
  const books = recordsWith().books.map((book) => ({
    ...book,
    isFinished: true,
    authors: book.id === "alice" ? ["Lewis Carroll"] : ["Henry David Thoreau"],
    language: book.id === "alice" ? "bg" : "en-US",
  }));
  const facts = [finished("alice"), finished("walden")];

  it("count with their authors and languages", () => {
    const sessions = [turned(30), turned(30, { id: "w", editionId: "walden-epub" })];
    expect(achievementsOf(recordsWith({ sessions, facts, books }))).toMatchObject({
      booksFinished: 2,
      authorsFinished: 2,
      languagesFinished: 2,
    });
  });

  it("earn nothing when they were only marked, and not read here", () => {
    const sessions = [turned(30)];
    expect(achievementsOf(recordsWith({ sessions, facts, books })).booksFinished).toBe(1);
    expect(finishedBooks(recordsWith({ sessions, facts, books }))).toBe(1);
  });
});
