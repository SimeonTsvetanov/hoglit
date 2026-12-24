// A place in a recording, in the form that all places are stored in (core.contracts, `Locator`).
import type { Locator } from "@app/core/contracts";
import { findChapter, type TimedChapter } from "@app/engines/player";

/** The text fields have to be there and say nothing, so any version of the rule for text does. */
const NO_COUNTING_RULE = 1;

/** Makes the place of a second. */
export function placeAt(chapters: readonly TimedChapter[], seconds: number): Locator {
  const { number, startsAt, endsAt } = findChapter(chapters, seconds);
  const length = endsAt - startsAt;
  return {
    chapter: number,
    charactersBefore: 0,
    countingRule: NO_COUNTING_RULE,
    around: { before: "", after: "" },
    progress: length <= 0 ? 0 : Math.min(1, Math.max(0, (seconds - startsAt) / length)),
    secondsBefore: Math.floor(Math.max(0, seconds)),
  };
}
