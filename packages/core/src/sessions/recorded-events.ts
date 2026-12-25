// Which events are kept for ever, and how one becomes a fact.
import type { EventName, EventPayload } from "../contracts/index.ts";
import { localTimeOf, type Moment } from "./moment.ts";
import type { Fact } from "./records.ts";

/**
 * The events of which each becomes a {@link Fact}. `session.ended` is not here: its fact is the session itself.
 *
 * A name is never taken out, because facts with it lie on the devices of readers.
 */
export const RECORDED_EVENTS = [
  "book.added",
  "book.removed",
  "book.finished",
  "companion.renamed",
  "look.changed",
  "reward.earned",
] as const satisfies readonly EventName[];

/** Names one event that becomes a fact. */
export type RecordedEvent = (typeof RECORDED_EVENTS)[number];

/**
 * Makes the fact about an event.
 *
 * @param what - Which event it was. One that is not recorded does not compile.
 * @param payload - What it carried.
 * @param now - When it happened, by the clock and in the time zone of the device.
 */
export function factOf<Name extends RecordedEvent>(
  what: Name,
  payload: EventPayload<Name>,
  now: Moment,
): Fact {
  return { what, at: now.at, ...localTimeOf(now), details: { ...payload } };
}
