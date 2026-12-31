// Time with a book that this app has not seen: a book of paper, another reader. How it is known again, for everybody who counts. How it
// is made: write-by-hand.ts, which only the sheet for it needs.
import type { Session } from "../contracts/index.ts";

/**
 * What stands where a session has its book. It has the form of a book number (`isBookNumber`) and is the same on every device, so
 * the server takes it as it is and another device knows it again. It never stands for a book.
 */
export const BY_HAND = "n-00000000-0000-4000-8000-000000000000";

/** Tells whether a reader has written this time down, and no screen has counted it. */
export const isByHand = ({ editionId }: Pick<Session, "editionId">): boolean =>
  editionId === BY_HAND;

/**
 * Tells whether the hour of a session is known. Up to version 0.79 nobody was asked at which hour it was: what was written down then
 * holds the moment of the writing, and ends when it begins.
 */
export const knowsHour = (session: Pick<Session, "editionId" | "startedAt" | "endedAt">): boolean =>
  !isByHand(session) || session.endedAt > session.startedAt;
