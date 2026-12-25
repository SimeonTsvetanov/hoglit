// A session while it goes on: a value that counts the time it is told of. Which time and which words count is decided here
// and in continue-session.ts, which also cuts it at midnight.
import type { Locator, Session, SessionMode } from "../contracts/index.ts";
import { localTimeOf, type Moment } from "./moment.ts";

const MS_PER_SECOND = 1_000;

/** How long time counts as reading after the last touch: 5 minutes, enough for a slow page (`docs/SPEC.md` DEF-11). */
export const COUNTS_AFTER_TOUCH_MS = 5 * 60 * MS_PER_SECOND;

/** How long sound counts as listening after the last touch: 3 hours. Then somebody has fallen asleep, and it only plays on. */
const SOUND_COUNTS_AFTER_TOUCH_MS = 180 * 60 * MS_PER_SECOND;

/**
 * The most that counts between two looks at a session that plays. The player looks every few seconds; after a longer gap the
 * device was asleep, and no sound played.
 */
const MOST_BETWEEN_LOOKS_MS = 90 * MS_PER_SECOND;

/** What somebody begins to read. */
export interface SessionStart {
  /** A new random id. The stored session will have it. */
  readonly id: string;
  readonly editionId: string;
  /** Where the book was opened. */
  readonly from: Locator;
  readonly appVersion: string;
  /** `"read"` when left out. Listening counts by the sound, reading by the touches. */
  readonly mode?: Extract<SessionMode, "read" | "listen" | "readaloud">;
}

/** A page that was left before its words counted, and the active time it had until then. */
interface UnfinishedPage {
  readonly place: Locator;
  readonly onPageMs: number;
}

/**
 * A session that goes on, in memory. It is not stored as it is: what is stored has the fields of a finished session
 * ({@link toRecord}), so that after a crash it becomes one unchanged. Whoever holds one changes nothing in it and hands it
 * back to the functions that do.
 */
export interface RunningSession extends SessionStart {
  /** The id of the part before midnight, when there is one. */
  readonly continues?: string;
  readonly startedAt: Moment;
  /** Up to when the time has been counted. */
  readonly countedTo: number;
  readonly activeMs: number;
  readonly idleMs: number;
  /**
   * How much longer time counts without another touch. Kept instead of the moment of the touch: when somebody sets the
   * clock back an hour, that moment would lie in the future, and the hour would count.
   */
  readonly countsForMs: number;
  /** The active time on the page that is open now. */
  readonly onPageMs: number;
  /** So that a look back, or at a footnote, takes nothing from the page it interrupted. Only the last such page is kept. */
  readonly unfinishedPage: UnfinishedPage | undefined;
  /** Where the reader is now. */
  readonly to: Locator;
  readonly words: number;
  /** The active time on the pages whose words are in `words`. */
  readonly wordMs: number;
  /** The speed of the sound that plays now; 0 while none does. */
  readonly speed: number;
  /** The length of the recording that was played. */
  readonly audioMs: number;
}

/** A session as it is stored: under `id`, as `openSession` while it goes on and as `session` once it has ended. */
export interface SessionRecord {
  readonly id: string;
  readonly fields: Session;
}

/** Whether the book is heard, from a recording or from a voice. */
const isHeard = ({ mode }: Pick<SessionStart, "mode">): boolean =>
  mode === "listen" || mode === "readaloud";

/** Returns how long time counts after a touch in a session of this kind. */
export function countsAfterTouch(start: Pick<SessionStart, "mode">): number {
  return isHeard(start) ? SOUND_COUNTS_AFTER_TOUCH_MS : COUNTS_AFTER_TOUCH_MS;
}

/** Begins a session. To open a book is a touch. */
export function startSession(start: SessionStart, now: Moment): RunningSession {
  return {
    ...start,
    startedAt: now,
    countedTo: now.at,
    activeMs: 0,
    idleMs: 0,
    countsForMs: countsAfterTouch(start),
    onPageMs: 0,
    unfinishedPage: undefined,
    to: start.from,
    words: 0,
    wordMs: 0,
    speed: 0,
    audioMs: 0,
  };
}

/**
 * Begins a session anew where the reader is, for one whose history was deleted meanwhile. Nothing of the old one is in it,
 * but how much longer time counts: nobody has touched anything.
 */
export function startAnew(session: RunningSession, id: string, now: Moment): RunningSession {
  const { editionId, to, appVersion, countsForMs, mode = "read", speed } = session;
  const start = { id, editionId, from: to, appVersion, mode };
  return { ...startSession(start, now), countsForMs, speed };
}

/** Returns the most that can count now. While somebody listens, only time with sound does. */
function mostThatCounts(session: RunningSession): number {
  const { speed, countsForMs } = session;
  if (!isHeard(session)) return countsForMs;
  return speed === 0 ? 0 : Math.min(countsForMs, MOST_BETWEEN_LOOKS_MS);
}

/**
 * Counts the time up to a moment: active as long as the last touch reaches, then idle.
 *
 * A clock that was set back adds nothing, and the count goes on from where it stands.
 */
export function countUpTo(session: RunningSession, at: number): RunningSession {
  const passed = Math.max(0, at - session.countedTo);
  const active = Math.min(passed, mostThatCounts(session));
  return {
    ...session,
    countedTo: at,
    activeMs: session.activeMs + active,
    idleMs: session.idleMs + passed - active,
    countsForMs: session.countsForMs - active,
    onPageMs: session.onPageMs + active,
    audioMs: session.audioMs + active * session.speed,
  };
}

/** Lets a part begin at another moment, with nothing counted. The last touch and the page go on, because the reader does. */
export function beginAt(part: RunningSession, startedAt: Moment): RunningSession {
  return {
    ...part,
    startedAt,
    countedTo: startedAt.at,
    activeMs: 0,
    idleMs: 0,
    words: 0,
    wordMs: 0,
    audioMs: 0,
  };
}

/** Begins the part after midnight, where the reader is now. */
export function continueAfterMidnight(
  part: RunningSession,
  startedAt: Moment,
  id: string,
): RunningSession {
  return { ...beginAt(part, startedAt), id, continues: part.id, from: part.to };
}

/** Returns what is stored about a session as it stands now. Seconds are rounded down: never more than have passed. */
export function toRecord(session: RunningSession): SessionRecord {
  const { id, editionId, startedAt, from, to, words, appVersion, continues } = session;
  const { mode = "read", activeMs, audioMs } = session;
  const fields: Session = {
    editionId,
    mode,
    startedAt: startedAt.at,
    endedAt: session.countedTo,
    ...localTimeOf(startedAt),
    activeSeconds: Math.floor(activeMs / MS_PER_SECOND),
    idleSeconds: Math.floor(session.idleMs / MS_PER_SECOND),
    from,
    to,
    words,
    wordSeconds: Math.floor(session.wordMs / MS_PER_SECOND),
    audioSeconds: Math.floor(audioMs / MS_PER_SECOND),
    // Two digits are enough for a speed, and a sum of small steps has many more.
    playbackSpeed:
      audioMs === 0 ? null : Math.max(0.01, Math.round((audioMs / activeMs) * 100) / 100),
    appVersion,
    ...(continues === undefined ? {} : { continues }),
  };
  return { id, fields };
}
