// When the time that is written down began: a day and a minute of it, never so late that it would end in the future. Only calculations.
import { numberOfDay } from "@app/core/metrics";
import { localTimeOf, type Moment } from "@app/core/sessions";

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;

/** Nobody remembers a beginning more exactly than this, in minutes. */
export const START_STEP = 15;
/** The last beginning that a day has. */
export const LAST_START = MINUTES_PER_DAY - START_STEP;

/** A beginning on the calendar and the clock of the reader. */
export interface Start {
  /** YYYY-MM-DD. */
  readonly day: string;
  /** Since midnight. */
  readonly minute: number;
}

/** Says whether a later beginning would end in the future, or is on the next day. */
export const isLatest = (start: Start, minutes: number, now: Moment): boolean =>
  start.minute === LAST_START ||
  fitStart({ ...start, minute: start.minute + START_STEP }, minutes, now).minute === start.minute;

const countOf = ({ day, minute }: Start): number => numberOfDay(day) * MINUTES_PER_DAY + minute;

function startAt(count: number): Start {
  const { day } = localTimeOf({ at: count * MS_PER_MINUTE, timeZone: "UTC", utcOffsetMinutes: 0 });
  return { day, minute: count - numberOfDay(day) * MINUTES_PER_DAY };
}

/**
 * Returns the beginning that holds: the chosen one, or the last possible one when nothing was chosen, or when the time would not be
 * over by now. Shortly after midnight that is on the day before.
 *
 * @param minutes - How long it took.
 */
export function fitStart(chosen: Start | undefined, minutes: number, now: Moment): Start {
  const today = Math.floor(now.at / MS_PER_MINUTE) + now.utcOffsetMinutes;
  const latest = Math.floor((today - minutes) / START_STEP) * START_STEP;
  return startAt(chosen === undefined ? latest : Math.min(countOf(chosen), latest));
}
