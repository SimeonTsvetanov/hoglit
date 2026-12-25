// The rewards: what is earned for ever, by reading and by nothing else. Data, not code: a new one is one more row.
import type { Achievement } from "./achievements.ts";

/** What the rewards of a group have in common. The cabinet shows the groups in this order. */
export const REWARD_GROUPS = [
  "oneDay",
  "oneSitting",
  "days",
  "weeks",
  "months",
  "hours",
  "books",
  "listening",
  "timesOfDay",
  "specialDays",
  "together",
  "variety",
] as const;
/** Names a group. */
export type RewardGroup = (typeof REWARD_GROUPS)[number];

interface RewardRow {
  /** Never renamed and never used again: it lies on the devices of readers. */
  readonly code: string;
  readonly group: RewardGroup;
  /** What is counted, and how much of it earns the reward. */
  readonly counts: Achievement;
  readonly goal: number;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** Makes the rows that count one thing up to several goals. The code is the name of the row with its number. */
function steps<const Name extends string, const Number extends number>(
  name: Name,
  { group, counts, each = 1 }: Pick<RewardRow, "group" | "counts"> & { readonly each?: number },
  numbers: readonly Number[],
): readonly (RewardRow & { readonly code: `${Name}-${Number}` })[] {
  return numbers.map((number) => ({
    code: `${name}-${String(number)}` as `${Name}-${Number}`,
    group,
    counts,
    goal: number * each,
  }));
}

/**
 * All rewards, in each group from the first to the last. The hours of one day and of one sitting end at five: nobody should
 * read longer than is good for them to earn something.
 */
export const REWARDS = [
  ...steps(
    "day",
    { group: "oneDay", counts: "bestDaySeconds", each: MINUTE },
    [1, 30, 60, 120, 180, 300],
  ),
  ...steps(
    "sit",
    { group: "oneSitting", counts: "longestSittingSeconds", each: MINUTE },
    [20, 45, 90, 150],
  ),
  ...steps(
    "days",
    { group: "days", counts: "daysWithBook" },
    [3, 7, 14, 30, 50, 75, 100, 150, 200, 300, 365, 500, 730, 1000, 1500, 2000, 3000, 5000],
  ),
  ...steps("weeks", { group: "weeks", counts: "fullWeeks" }, [1, 2, 4, 8, 12, 26, 52, 104]),
  ...steps("month", { group: "months", counts: "bestMonthDays" }, [10, 15, 20, 25]),
  ...steps("whole", { group: "months", counts: "wholeMonths" }, [1, 3, 6, 12]),
  ...steps(
    "hours",
    { group: "hours", counts: "allSeconds", each: HOUR },
    [5, 10, 25, 50, 100, 200, 300, 500, 750, 1000, 2000, 3000],
  ),
  ...steps(
    "books",
    { group: "books", counts: "booksFinished" },
    [1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 75, 100, 200, 365],
  ),
  ...steps(
    "listen",
    { group: "listening", counts: "listenedSeconds", each: HOUR },
    [1, 5, 10, 25, 50, 100, 250],
  ),
  ...steps("early", { group: "timesOfDay", counts: "earlyDays" }, [5, 30]),
  ...steps("late", { group: "timesOfDay", counts: "lateDays" }, [5, 30]),
  ...steps("noon", { group: "timesOfDay", counts: "noonDays" }, [10]),
  ...steps("weekends", { group: "timesOfDay", counts: "fullWeekends" }, [4, 26]),
  { code: "new-year", group: "specialDays", counts: "newYearDays", goal: 1 },
  { code: "leap-day", group: "specialDays", counts: "leapDays", goal: 1 },
  { code: "childrens-books", group: "specialDays", counts: "childrensBookDays", goal: 1 },
  { code: "book-day", group: "specialDays", counts: "worldBookDays", goal: 1 },
  { code: "letters", group: "specialDays", counts: "lettersDays", goal: 1 },
  { code: "midsummer", group: "specialDays", counts: "midsummerDays", goal: 1 },
  { code: "christmas", group: "specialDays", counts: "christmasDays", goal: 1 },
  ...steps("years", { group: "together", counts: "yearsTogether" }, [1, 2, 3, 5, 10]),
  { code: "authors-5", group: "variety", counts: "authorsFinished", goal: 5 },
  { code: "languages-2", group: "variety", counts: "languagesFinished", goal: 2 },
  { code: "both-ways", group: "variety", counts: "daysReadAndHeard", goal: 1 },
  { code: "four-seasons", group: "variety", counts: "seasons", goal: 4 },
] as const satisfies readonly RewardRow[];

/** One reward. */
export type Reward = (typeof REWARDS)[number];
/** The permanent code of one, such as `day-300`. */
export type RewardCode = Reward["code"];
