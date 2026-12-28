// What the things in the later cabins show: numbers of the reader, all of them from `core.metrics` and `core.rewards`.
import { measure, type ReadingRecords } from "@app/core/metrics";
import { finishedBooks, REWARDS } from "@app/core/rewards";
import type { RoomFacts } from "../room/room-facts.ts";

/** What the cabins know of the reader. */
export interface ShipFacts {
  readonly goalIsReached: boolean;
  readonly finished: number;
  readonly finishedThisYear: number;
  readonly secondsHeard: number;
  readonly daysWithBook: number;
  readonly secondsInAll: number;
  /** The months of this year with a book in them, as 1 to 12. */
  readonly months: readonly number[];
  readonly rewards: { readonly found: number; readonly all: number };
}

/**
 * Gathers them.
 *
 * @param rewards - How many rewards were earned.
 */
export function gatherShipFacts(
  records: ReadingRecords,
  { day }: Pick<RoomFacts, "day">,
  rewards: number,
): ShipFacts {
  const year = records.today.slice(0, 4);
  const inMonth = (month: number): number => {
    const start = `${year}-${String(month).padStart(2, "0")}`;
    return (
      measure("days.active", records, { days: { from: `${start}-01`, to: `${start}-31` } }) ?? 0
    );
  };
  const thisYear = { days: { from: `${year}-01-01`, to: `${year}-12-31` } };
  return {
    goalIsReached: day.share === 1,
    finished: finishedBooks(records),
    finishedThisYear: measure("books.finished", records, thisYear) ?? 0,
    secondsHeard: measure("time.listened", records) ?? 0,
    daysWithBook: measure("days.active", records) ?? 0,
    secondsInAll: measure("time.total", records) ?? 0,
    months: Array.from({ length: 12 }, (_, index) => index + 1).filter(
      (month) => inMonth(month) > 0,
    ),
    rewards: { found: Math.min(rewards, REWARDS.length), all: REWARDS.length },
  };
}
