// What counts as reading. Each function gets a session and the time it is, and returns the next session. Nothing here has a
// clock or a timer: whoever keeps the session looks at the clock and calls.
import type { Locator, Outline } from "../contracts/index.ts";
import { dayNumberOf, type Moment, startOfDay } from "./moment.ts";
import {
  beginAt,
  continueAfterMidnight,
  countsAfterTouch,
  countUpTo,
  type RunningSession,
  type SessionRecord,
  toRecord,
} from "./running-session.ts";
import { canBeReadIn } from "./speed.ts";
import { countWordsBetween } from "./text-length.ts";

/**
 * What the holder of a session saw.
 *
 * - `check`: nothing. The clock is looked at, so that the session can be saved.
 * - `touch`: any touch or key, or the page came back to the front.
 * - `turn`: the page was turned, forward or back. The outline, when there is one, says how many words that were.
 * - `jump`: another place was opened from the contents or a link. What lies between was not read.
 * - `hide`: the page is not in front any more. Nothing counts until the next touch.
 * - `play`: the reader let the sound begin, or gave it another speed. `silence`: it stopped, for whatever reason.
 * - `heard`: the sound has come to a place by itself. No touch.
 */
export type Seen =
  | { readonly kind: "check" | "touch" | "hide" | "silence" }
  | { readonly kind: "play"; readonly speed: number }
  | { readonly kind: "heard"; readonly to: Locator }
  | { readonly kind: "turn"; readonly to: Locator; readonly outline: Outline | undefined }
  | { readonly kind: "jump"; readonly to: Locator };

/** What the holder of a session gives each time. */
export interface NextStep {
  readonly seen: Seen;
  readonly now: Moment;
  /** Makes a new random id, asked for when midnight begins a new part. */
  readonly makeId: () => string;
}

/** What has become of a running session. */
export interface SessionProgress {
  readonly running: RunningSession;
  /** The parts that midnight has ended since the last call, the oldest first. Nearly always none. */
  readonly ended: readonly SessionRecord[];
}

/** Whether a part after midnight holds nothing. The first part of a session is kept in any case: a book was opened. */
function isEmptyPart({ continues, activeMs, words }: RunningSession): boolean {
  return continues !== undefined && activeMs === 0 && words === 0;
}

/**
 * Counts the time up to now, and cuts the session wherever the reader's day has changed.
 *
 * @remarks
 * - A day never goes back. After a flight to the west, or with a clock set back, the session keeps the day it has. So a clock
 *   that was days ahead when it was looked at leaves the rest of this session on that later day; the next one is right.
 * - After a flight to the east the new day may have begun long ago. Then the session is cut where it was last counted, and
 *   what was read before stays on its old day.
 * - A book that lies open for days, or a clock set far forward, makes no empty session for each day: the last part begins with
 *   today, and the idle time of the days between is dropped.
 */
function passTime(
  session: RunningSession,
  { now, makeId }: Omit<NextStep, "seen">,
): SessionProgress {
  const today = dayNumberOf(now);
  const ended: SessionRecord[] = [];
  let running = session;
  while (dayNumberOf(running.startedAt) < today) {
    const nextDay = startOfDay(dayNumberOf(running.startedAt) + 1, now);
    // Not before the time that is counted already (a flight to the east), and not after now (such a flight and a clock set
    // back). When summer time began or ended since that midnight it is an hour off, and at most the 5 minutes after a touch
    // lie on the wrong side of it.
    const midnight = Math.min(now.at, Math.max(running.countedTo, nextDay));
    const part = countUpTo(running, midnight);
    // While time still counts, the next part begins at that midnight. Otherwise it begins with today.
    const goesOnAt = part.countsForMs > 0 ? midnight : Math.max(midnight, startOfDay(today, now));
    const next = { ...now, at: goesOnAt };
    if (isEmptyPart(part)) {
      running = beginAt(part, next);
    } else {
      ended.push(toRecord(part));
      running = continueAfterMidnight(part, next, makeId());
    }
  }
  return { running: countUpTo(running, now.at), ended };
}

/**
 * Returns the words on the pages just turned, or 0 when nobody could have read them in the time that counted there. Going
 * back has no words either.
 */
function countWordsRead(
  session: RunningSession,
  to: Locator,
  outline: Outline | undefined,
): number {
  const words = countWordsBetween(outline, session.to, to);
  return canBeReadIn(words, session.onPageMs) ? words : 0;
}

function isSamePlace(a: Locator, b: Locator): boolean {
  return a.chapter === b.chapter && a.charactersBefore === b.charactersBefore;
}

/** Moves the reader to another page, and adds the words that he has read on the page he leaves. */
function moveTo(session: RunningSession, to: Locator, words: number): RunningSession {
  // The page that is open already was not left, for example by a tap on its own chapter in the contents: only a touch.
  if (isSamePlace(session.to, to)) return { ...session, countsForMs: countsAfterTouch(session) };
  const { to: leftPlace, onPageMs, unfinishedPage } = session;
  const isBack = unfinishedPage !== undefined && isSamePlace(unfinishedPage.place, to);
  return {
    ...session,
    countsForMs: countsAfterTouch(session),
    to,
    onPageMs: isBack ? unfinishedPage.onPageMs : 0,
    unfinishedPage: words > 0 ? undefined : { place: leftPlace, onPageMs },
    words: session.words + words,
    wordMs: session.wordMs + (words > 0 ? onPageMs : 0),
  };
}

function applySeen(session: RunningSession, seen: Seen): RunningSession {
  switch (seen.kind) {
    case "check":
      return session;
    case "touch":
      return { ...session, countsForMs: countsAfterTouch(session) };
    case "play":
      return { ...session, countsForMs: countsAfterTouch(session), speed: seen.speed };
    case "silence":
      return { ...session, speed: 0 };
    case "heard":
      return { ...session, to: seen.to };
    case "hide":
      return { ...session, countsForMs: 0 };
    case "turn":
      return moveTo(session, seen.to, countWordsRead(session, seen.to, seen.outline));
    case "jump":
      return moveTo(session, seen.to, 0);
  }
}

/**
 * Takes a session on to now: counts the time since the last call, and then what was seen.
 *
 * @remarks
 * Time counts as active for at most 5 minutes after the last touch, turn or jump; the rest is idle. As long as the
 * clock goes forward, the result is the same however often this is called: a missed check loses nothing.
 *
 * Listening counts while the sound plays, whether or not the page is in front, for at most 3 hours after the last touch.
 * There a missed check does lose time: of a gap without a look only 90 seconds count, because the device was asleep.
 *
 * @example
 * const { running, ended } = continueSession(session, { seen: { kind: "touch" }, now, makeId });
 */
export function continueSession(
  session: RunningSession,
  { seen, ...time }: NextStep,
): SessionProgress {
  const { running, ended } = passTime(session, time);
  return { running: applySeen(running, seen), ended };
}

/**
 * Ends a session now, and returns everything to store: the parts that midnight has ended meanwhile, and the last one.
 *
 * @remarks
 * - Store all parts in one step, and only while the open session is still stored. A second call returns the first part under
 *   the same id, but each part after midnight gets a new id at each call and would be added twice.
 * - No session is too short to be returned. What was not recorded can never be recovered, and every number counts seconds, not
 *   sessions alone.
 */
export function endSession(
  session: RunningSession,
  time: Omit<NextStep, "seen">,
): readonly SessionRecord[] {
  const { running, ended } = passTime(session, time);
  return [...ended, toRecord(running)];
}
