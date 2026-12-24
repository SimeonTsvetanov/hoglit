// The form of one number about reading.
import type { ReadingRecords } from "./records.ts";

/** What a number counts. A screen chooses its words by it; `hour` is 0 to 23, and `weekday` 0 for Monday to 6 for Sunday. */
export type Unit =
  | "seconds"
  | "days"
  | "books"
  | "words"
  | "pages"
  | "words per minute"
  | "times"
  | "sessions"
  | "notes"
  | "hour"
  | "weekday"
  | "units"
  | "level";

/** One number about reading, calculated whenever it is asked for. */
export interface Metric<Id extends string = string> {
  /** Its name for ever, such as `time.read`. */
  readonly id: Id;
  readonly unit: Unit;
  /** `true`: a number about one book. Without a chosen book it has no answer. */
  readonly isAboutOneBook?: true;
  /**
   * Calculates it. The records are only those of the chosen days or book, in no order that anybody may rely on.
   *
   * @returns 0 for nothing yet, and `undefined` only when 0 would say something else, such as midnight.
   */
  readonly calculate: (records: ReadingRecords) => number | undefined;
}

/**
 * Describes a number. The compiler keeps its name, so that `measure` takes no other.
 *
 * @example
 * export const wordsRead = defineMetric({
 *   id: "words.read",
 *   unit: "words",
 *   calculate: ({ sessions }) => sumOf(sessions, ({ words }) => words),
 * });
 */
export function defineMetric<const Id extends string>(metric: Metric<Id>): Metric<Id> {
  return metric;
}

/** Adds up what each entry gives. */
export function sumOf<Entry>(entries: readonly Entry[], give: (entry: Entry) => number): number {
  return entries.reduce((sum, entry) => sum + give(entry), 0);
}

/** Returns the key with the largest sum, and of several the smallest key, so that the order of the entries never matters. */
export function largestOf(sums: ReadonlyMap<number, number>): number | undefined {
  let best: readonly [key: number, sum: number] | undefined;
  for (const [key, sum] of sums) {
    if (sum <= 0) continue;
    if (best === undefined || sum > best[1] || (sum === best[1] && key < best[0])) {
      best = [key, sum];
    }
  }
  return best?.[0];
}
