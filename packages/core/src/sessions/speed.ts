// How fast a reader reads, learned from the sessions.
import type { Session } from "../contracts/index.ts";

/**
 * The speed that a new reader starts with, in words per minute: the average of adults who silently read English non-fiction
 * (M. Brysbaert, "How many words do we read per minute?", Journal of Memory and Language 109, 2019).
 *
 * One value for every book, because it lies between the others: 260 for English fiction by the same study, and 230 and 215
 * for Bulgarian, whose words are longer. Those two are estimated from the length of the words; nobody has measured them. So for
 * an average reader the first time left is wrong by about a tenth, too short in Bulgarian. One reader can be much further from
 * the average, which is why his own speed counts from the first session.
 */
export const FIRST_WORDS_PER_MINUTE = 238;

/** As if a new reader had read that long at the first speed: after ten minutes his own speed counts for half. */
const FIRST_MINUTES = 10;

/**
 * Nobody reads faster and still takes the words in: it is four times the average. A page that was turned sooner was skipped,
 * and a session that says so tells nothing about the speed.
 */
const FASTEST_WORDS_PER_MINUTE = 1_000;

/**
 * Tells whether somebody could have read so many words in that time. When not, they were skipped: this is the difference
 * between reading and skipping, for the words of a session as for the end of a chapter or of the book. No words need no time.
 *
 * @param ms - The active time in which they could be seen.
 */
export function canBeReadIn(words: number, ms: number): boolean {
  return ms >= (words / FASTEST_WORDS_PER_MINUTE) * 60_000;
}

/** Below this the book lay open while the reader did something else, for example five minutes on each page of a phone. */
const SLOWEST_WORDS_PER_MINUTE = 40;

function tellsTheSpeed({ mode, words, wordSeconds }: Session): boolean {
  const wordsPerMinute = words / (wordSeconds / 60); // without a second it is infinite or no number, and both are refused
  return (
    mode === "read" &&
    wordsPerMinute >= SLOWEST_WORDS_PER_MINUTE &&
    wordsPerMinute <= FASTEST_WORDS_PER_MINUTE
  );
}

/**
 * Returns how many words a minute this reader reads.
 *
 * @remarks
 * Without a session it is {@link FIRST_WORDS_PER_MINUTE}, and each session moves it by as much as it is long. So there is
 * no day on which the app begins to know, a very short session changes next to nothing, and no session needs to be left out
 * for its length. One with an impossible speed is left out whole.
 *
 * Only the time on pages whose words were counted is taken, not all active time. The page that is open at the end is never
 * turned, so its minutes have no words: with them every session would look slower than it was.
 *
 * @param sessions - In any order. Those of one language give the speed in that language.
 */
export function learnSpeed(sessions: readonly Session[]): number {
  const told = sessions.filter(tellsTheSpeed);
  const words = told.reduce((sum, session) => sum + session.words, 0);
  const minutes = told.reduce((sum, session) => sum + session.wordSeconds, 0) / 60;
  return (FIRST_WORDS_PER_MINUTE * FIRST_MINUTES + words) / (FIRST_MINUTES + minutes);
}
