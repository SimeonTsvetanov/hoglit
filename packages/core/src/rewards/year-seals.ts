// The seal of a year. The rewards come to an end some day; a new year always brings a new seal.
import type { ReadingRecords } from "../metrics/index.ts";
import { daysWithBookIn } from "./days-with-book.ts";

/** What a seal is made of, from the first to the best, with the days with a book that it takes. */
export const SEAL_DAYS = { bronze: 50, silver: 150, gold: 250 } as const;
/** What a seal is made of. */
export type SealMetal = keyof typeof SEAL_DAYS;
const METALS = ["bronze", "silver", "gold"] as const satisfies readonly SealMetal[];

/** The seal of one year. */
export interface YearSeal {
  /** YYYY. */
  readonly year: string;
  readonly days: number;
  /** Missing before the first days for it are there. */
  readonly metal: SealMetal | undefined;
  /** The next one that this year can still become. Missing with the best. */
  readonly next: { readonly metal: SealMetal; readonly days: number } | undefined;
}

/** Returns the seal of every year with a book and of this one, the newest first. */
export function yearSealsOf(records: ReadingRecords): readonly YearSeal[] {
  const yearOf = (day: string): string => day.slice(0, "YYYY".length);
  const years = Map.groupBy(daysWithBookIn(records), yearOf);
  const thisYear = yearOf(records.today);
  if (!years.has(thisYear)) years.set(thisYear, []);
  return [...years]
    .map(([year, { length: days }]) => {
      const next = METALS.find((metal) => days < SEAL_DAYS[metal]);
      return {
        year,
        days,
        metal: METALS.findLast((metal) => days >= SEAL_DAYS[metal]),
        next: next && { metal: next, days: SEAL_DAYS[next] },
      };
    })
    .toSorted((a, b) => b.year.localeCompare(a.year));
}
