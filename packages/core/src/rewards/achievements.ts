// What a reader has done, in the numbers that the rewards count.
import { measure, measureByDay, type ReadingRecords, secondsByDay } from "../metrics/index.ts";
import { daysWithBookIn, monthsOf, seasonsOf, weeksOf, yearsBetween } from "./days-with-book.ts";
import { booksDone } from "./finished-books.ts";
import { honestSessions } from "./honest-time.ts";
import { daysAt } from "./times-of-day.ts";

/** The dates that readers keep, as MM-DD, by the number that counts the days with a book on them. */
const SPECIAL_DATES = {
  newYearDays: ["01-01"],
  leapDays: ["02-29"],
  /** The birthday of Hans Christian Andersen. */
  childrensBookDays: ["04-02"],
  worldBookDays: ["04-23"],
  /** The day of the Bulgarian alphabet and of Slavonic letters. */
  lettersDays: ["05-24"],
  midsummerDays: ["06-21"],
  christmasDays: ["12-24", "12-25", "12-26"],
} as const satisfies Readonly<Record<string, readonly string[]>>;

/** Names one number of a reader. */
export type Achievement =
  | "bestDaySeconds"
  | "longestSittingSeconds"
  | "daysWithBook"
  | "fullWeeks"
  | "fullWeekends"
  | "bestMonthDays"
  | "wholeMonths"
  | "allSeconds"
  | "listenedSeconds"
  | "booksFinished"
  | "authorsFinished"
  | "languagesFinished"
  | "earlyDays"
  | "noonDays"
  | "lateDays"
  | "yearsTogether"
  | "daysReadAndHeard"
  | "seasons"
  | keyof typeof SPECIAL_DATES;

/** All the numbers of one reader. Each only grows while somebody reads. */
export type Achievements = Readonly<Record<Achievement, number>>;

/** Calculates every number at once, because they share the slow part: to go through all sessions. */
export function achievementsOf(records: ReadingRecords): Achievements {
  const sessions = honestSessions(records.sessions);
  const honest = { ...records, sessions };
  const days = daysWithBookIn(records);
  const [weeks, months] = [weeksOf(days), monthsOf(days)];
  const done = booksDone(records, sessions);
  return {
    bestDaySeconds: Math.max(0, ...secondsByDay(honest).values()),
    longestSittingSeconds: measure("sessions.longest", honest) ?? 0,
    daysWithBook: days.length,
    fullWeeks: weeks.full,
    fullWeekends: weeks.fullWeekends,
    bestMonthDays: months.best,
    wholeMonths: months.whole,
    allSeconds: measure("time.total", honest) ?? 0,
    listenedSeconds: measure("time.listened", honest) ?? 0,
    booksFinished: done.books,
    authorsFinished: done.authors,
    languagesFinished: done.languages,
    earlyDays: daysAt(sessions, "early"),
    noonDays: daysAt(sessions, "noon"),
    lateDays: daysAt(sessions, "late"),
    ...daysOnDates(days),
    yearsTogether: yearsBetween(days),
    daysReadAndHeard: daysReadAndHeard(honest),
    seasons: seasonsOf(days),
  };
}

function daysOnDates(days: readonly string[]): Record<keyof typeof SPECIAL_DATES, number> {
  const on = (dates: readonly string[]): number =>
    days.filter((day) => dates.includes(day.slice("YYYY-".length))).length;
  return {
    newYearDays: on(SPECIAL_DATES.newYearDays),
    leapDays: on(SPECIAL_DATES.leapDays),
    childrensBookDays: on(SPECIAL_DATES.childrensBookDays),
    worldBookDays: on(SPECIAL_DATES.worldBookDays),
    lettersDays: on(SPECIAL_DATES.lettersDays),
    midsummerDays: on(SPECIAL_DATES.midsummerDays),
    christmasDays: on(SPECIAL_DATES.christmasDays),
  };
}

/** Less is a try. */
const LEAST_SECONDS_EACH_WAY = 5 * 60;

function daysReadAndHeard(records: ReadingRecords): number {
  const heard = measureByDay("time.listened", records);
  return [...measureByDay("time.read", records)].filter(
    ([day, read = 0]) =>
      read >= LEAST_SECONDS_EACH_WAY && (heard.get(day) ?? 0) >= LEAST_SECONDS_EACH_WAY,
  ).length;
}
