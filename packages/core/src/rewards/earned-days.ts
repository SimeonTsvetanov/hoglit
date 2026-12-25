// Since when a reward is earned: the day is in the fact that was recorded then.
import type { ReadingRecords } from "../metrics/index.ts";

/** Returns the day on which each reward was earned, by its code. After the history was deleted there is none. */
export const earnedDays = ({
  facts,
}: Pick<ReadingRecords, "facts">): ReadonlyMap<unknown, string> =>
  new Map(
    facts
      .filter(({ what }) => what === "reward.earned")
      .map(({ details, day }) => [details["code"], day]),
  );
