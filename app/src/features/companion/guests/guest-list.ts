// Who has come to see the hedgehog, worked out from the steps.
import {
  growthOf,
  stepsOf,
  stepsUntilVisitor,
  type VisitorCode,
  visitorNow,
  VISITORS,
  visitorsUpTo,
} from "@app/core/companion";
import type { ReadingRecords } from "@app/core/metrics";

/** The guests of the room. */
export interface GuestList {
  /** Who leans on the sill now. */
  readonly here: VisitorCode | undefined;
  /** Every guest in the order in which they come first, and how often each was here. */
  readonly all: readonly { readonly code: VisitorCode; readonly times: number }[];
  /** How many different ones have been here. */
  readonly met: number;
  /** In how many steps the next one comes. */
  readonly until: number;
}

/** Works out the list. */
export function guestListOf(records: ReadingRecords): GuestList {
  const steps = stepsOf(growthOf(records.sessions, records.earlierGrowth));
  const times = Map.groupBy(visitorsUpTo(steps), (code) => code);
  return {
    here: visitorNow(steps),
    all: VISITORS.map((code) => ({ code, times: times.get(code)?.length ?? 0 })),
    met: times.size,
    until: stepsUntilVisitor(steps),
  };
}
