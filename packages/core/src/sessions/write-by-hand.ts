// Makes a session of what the reader writes down, so that the day, the hedgehog, the statistics and the profile need to know nothing new.
import type { SessionMode } from "../contracts/index.ts";
import { BY_HAND } from "./by-hand.ts";
import { localTimeOf, type Moment } from "./moment.ts";
import type { SessionRecord } from "./running-session.ts";

/** How much may be written down, in minutes: at once, and for one day. Nobody holds a book for longer. */
export const HAND_MINUTES = { least: 5, most: 240, step: 5, mostOfDay: 960 } as const;

/** What a reader writes down. */
export interface HandTime {
  readonly minutes: number;
  readonly mode: Extract<SessionMode, "read" | "listen">;
  /** When it began, by the clock that the reader had on that day. */
  readonly start: Moment;
}

/** What only the app knows. */
interface Around {
  /** A random id. */
  readonly id: string;
  readonly appVersion: string;
}

const MS_PER_MINUTE = 60_000;
/** It is in no text, so it has no place. */
const NOWHERE = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
} as const;

/**
 * Makes a session of what the reader writes down. All of it belongs to the day on which it began. It is no single sitting: a break may
 * be in it.
 *
 * @example
 * writeByHand({ minutes: 30, mode: "read", start }, { id, appVersion });
 */
export function writeByHand(
  { minutes, mode, start }: HandTime,
  { id, appVersion }: Around,
): SessionRecord {
  return {
    id,
    fields: {
      editionId: BY_HAND,
      mode,
      startedAt: start.at,
      endedAt: start.at + minutes * MS_PER_MINUTE,
      ...localTimeOf(start),
      activeSeconds: minutes * 60,
      idleSeconds: 0,
      from: NOWHERE,
      to: NOWHERE,
      words: 0,
      wordSeconds: 0,
      audioSeconds: 0,
      playbackSpeed: null,
      appVersion,
    },
  };
}
