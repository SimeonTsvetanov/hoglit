// How long was read, and how long was listened.
import type { SessionMode } from "../../contracts/index.ts";
import { defineMetric, sumOf } from "../metric.ts";
import type { ReadingRecords } from "../records.ts";

/** Every way to use a book is either reading or listening, so both together are always the whole. */
const IS_READING: Readonly<Record<SessionMode, boolean>> = {
  read: true,
  gamebook: true,
  listen: false,
  readaloud: false,
  linked: false, // the recording leads, and the eyes follow
};

const secondsIn = (sessions: ReadingRecords["sessions"]): number =>
  sumOf(sessions, ({ activeSeconds }) => activeSeconds);

/** The time spent reading with the eyes. */
export const timeRead = defineMetric({
  id: "time.read",
  unit: "seconds",
  calculate: ({ sessions }) => secondsIn(sessions.filter(({ mode }) => IS_READING[mode])),
});

/** The time spent listening. 0 until wave 2, which brings the first sound. */
export const timeListened = defineMetric({
  id: "time.listened",
  unit: "seconds",
  calculate: ({ sessions }) => secondsIn(sessions.filter(({ mode }) => !IS_READING[mode])),
});

/** All time with a book. */
export const timeTotal = defineMetric({
  id: "time.total",
  unit: "seconds",
  calculate: ({ sessions }) => secondsIn(sessions),
});
