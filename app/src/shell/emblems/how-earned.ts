// What a reward asks for, in words: one sentence for each thing that is counted.
import type { Achievement } from "@app/core/rewards";
import type { EmblemsKey as Key } from "./emblem-words.ts";

/** The names that have a text for one and one for several. */
type CountedKey = Key extends infer One
  ? One extends `${infer Name}.other`
    ? Name
    : never
  : never;

/** How the goal is written into the sentence: as hours and minutes, as a number, or not at all. */
export type HowEarned =
  | { readonly form: "time"; readonly key: Key }
  | { readonly form: "count"; readonly key: CountedKey }
  | { readonly form: "once"; readonly key: Key };

/** The sentence of each thing that is counted. */
export const HOW_EARNED = {
  bestDaySeconds: { form: "time", key: "how.bestDaySeconds" },
  longestSittingSeconds: { form: "time", key: "how.longestSittingSeconds" },
  allSeconds: { form: "time", key: "how.allSeconds" },
  listenedSeconds: { form: "time", key: "how.listenedSeconds" },
  daysWithBook: { form: "count", key: "how.daysWithBook" },
  fullWeeks: { form: "count", key: "how.fullWeeks" },
  fullWeekends: { form: "count", key: "how.fullWeekends" },
  bestMonthDays: { form: "count", key: "how.bestMonthDays" },
  wholeMonths: { form: "count", key: "how.wholeMonths" },
  booksFinished: { form: "count", key: "how.booksFinished" },
  authorsFinished: { form: "count", key: "how.authorsFinished" },
  languagesFinished: { form: "count", key: "how.languagesFinished" },
  earlyDays: { form: "count", key: "how.earlyDays" },
  noonDays: { form: "count", key: "how.noonDays" },
  lateDays: { form: "count", key: "how.lateDays" },
  yearsTogether: { form: "count", key: "how.yearsTogether" },
  newYearDays: { form: "once", key: "how.newYearDays" },
  leapDays: { form: "once", key: "how.leapDays" },
  childrensBookDays: { form: "once", key: "how.childrensBookDays" },
  worldBookDays: { form: "once", key: "how.worldBookDays" },
  lettersDays: { form: "once", key: "how.lettersDays" },
  midsummerDays: { form: "once", key: "how.midsummerDays" },
  christmasDays: { form: "once", key: "how.christmasDays" },
  daysReadAndHeard: { form: "once", key: "how.daysReadAndHeard" },
  seasons: { form: "once", key: "how.seasons" },
} as const satisfies Readonly<Record<Achievement, HowEarned>>;
