// How much was read, and how fast.
import { learnSpeed } from "../../sessions/index.ts";
import { defineMetric, sumOf } from "../metric.ts";

/** A book on a screen has no fixed pages, so a page is that many words: about what a printed novel has on one. Ours. */
const WORDS_PER_PAGE = 250;

/** Words that were read or heard. Those that were only skipped do not count. */
export const wordsRead = defineMetric({
  id: "words.read",
  unit: "words",
  calculate: ({ sessions }) => sumOf(sessions, ({ words }) => words),
});

/** Pages of a printed book, estimated from the words. Whoever shows it says "about". */
export const pagesEstimated = defineMetric({
  id: "pages.estimated",
  unit: "pages",
  calculate: ({ sessions }) => Math.round(sumOf(sessions, ({ words }) => words) / WORDS_PER_PAGE),
});

/** How fast this reader reads, as `core.sessions` learns it. 0 as long as no page has told it anything. */
export const speedWords = defineMetric({
  id: "speed.words",
  unit: "words per minute",
  calculate: ({ sessions }) => {
    const told = sessions.filter(({ mode, wordSeconds }) => mode === "read" && wordSeconds > 0);
    return told.length === 0 ? 0 : Math.round(learnSpeed(told));
  },
});

/** The average speed of what was heard, 1 for the speed of the recording. 0 until something was played. */
export const speedPlayback = defineMetric({
  id: "speed.playback",
  unit: "times",
  calculate: ({ sessions }) => {
    const heard = sumOf(sessions, ({ audioSeconds }) => audioSeconds);
    if (heard === 0) return 0;
    return (
      sumOf(sessions, ({ audioSeconds, playbackSpeed }) => audioSeconds * (playbackSpeed ?? 1)) /
      heard
    );
  },
});
