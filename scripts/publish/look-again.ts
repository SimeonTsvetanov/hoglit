// Patience with the edge: "The deployment change takes time to reach every location on the network"
// (https://developers.cloudflare.com/workers/static-assets/direct-upload/), a few seconds as a rule. On
// 2026-12-28 a single file of 592 was still missing after more than a minute, twice, and a good version was taken back. What is wrong
// in the first moments is therefore looked at again before it is called wrong.
import type { Difference } from "./live-check.ts";

/** The time of a publication. A test hands over one that only counts. */
export interface Clock {
  /** Milliseconds since some moment that stays the same. */
  readonly now: () => number;
  readonly wait: (milliseconds: number) => Promise<void>;
}

/**
 * How long the edge may need. No look begins later, whether the time went into the pauses or into an address that hangs. The
 * job in publish.yml has a limit too, and must not end between a publication and its put back.
 */
const PATIENCE_MS = 240_000;
const PAUSE_MS = 5000;

/**
 * Looks until nothing is wrong, or until the time is over.
 *
 * Each look is a whole one. Files that were right at different moments would not prove that one version is there.
 *
 * @returns What the last look found: nothing when all is well.
 */
export async function lookAgain(
  look: () => Promise<readonly Difference[]>,
  { now, wait }: Clock,
): Promise<readonly Difference[]> {
  const end = now() + PATIENCE_MS;
  let found = await look();
  while (found.length > 0 && now() + PAUSE_MS <= end) {
    await wait(PAUSE_MS);
    found = await look();
  }
  return found;
}
