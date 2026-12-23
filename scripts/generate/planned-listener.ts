// How the module plan writes that a module hears an event. The code is compared with it (module-list.ts), and the marks
// are compared with the waves of the senders (module-rules.ts).
import type { EventName, Wave } from "@app/core/contracts";

/** Stands between an event and its wave, in the words the plan uses for every part of a module that comes later. */
export const WAVE_MARK = " from wave ";

/**
 * An event that a module hears, as its line in the plan writes it: `note.changed`, or `note.changed from wave 3`.
 *
 * The wave mark names the wave that brings the first sender. Until that wave is finished the module may go without the
 * listener, although its own wave is over: nobody would call it.
 */
export type PlannedListener = EventName | `${EventName}${typeof WAVE_MARK}${Wave}`;

/**
 * Takes a planned listener apart: its event, and the wave of its mark, which is `undefined` when the listener is due
 * together with its module.
 */
export function readListener(planned: PlannedListener): {
  readonly event: EventName;
  readonly fromWave: Wave | undefined;
} {
  const [event, wave] = planned.split(WAVE_MARK);
  return {
    event: event as EventName, // because every planned listener begins with its event
    fromWave: wave === undefined ? undefined : (Number(wave) as Wave), // because only a wave follows the mark
  };
}
