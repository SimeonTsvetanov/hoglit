// Which time counts for a reward: reading that shows, and not an app that lies open.
import type { Session, Stored } from "../contracts/index.ts";
import { isByHand } from "../sessions/index.ts";

/** From this share of turned pages on, the time that the rest took counts too: a picture, a hard page, a thought. */
const LEAST_SHARE_TURNED = 0.5;

/**
 * Returns the seconds of a session that count.
 *
 * A session counts by itself for at most five minutes after the last page was turned, and sound for three hours after the last
 * touch (`core.sessions`). That is good enough for a day in the calendar and too easy for a medal: who touches the screen from
 * time to time could stay on one page for hours. So in a text only a session counts whole in which most of the time went by on
 * pages that were then turned, at a speed at which people read; of any other, only the time of those pages.
 */
export function honestSeconds(session: Session): number {
  const { mode, activeSeconds, wordSeconds } = session;
  if (isByHand(session)) return activeSeconds; // nobody writes down by mistake
  if (mode !== "read" && mode !== "gamebook") return activeSeconds; // what was heard went on by itself
  if (wordSeconds >= activeSeconds * LEAST_SHARE_TURNED) return activeSeconds;
  if (session.words === 0 && hasMoved(session)) return activeSeconds; // a book of pictures has no words to count
  return wordSeconds;
}

function hasMoved({ from, to }: Session): boolean {
  return from.chapter !== to.chapter || from.progress !== to.progress;
}

/** Returns the sessions with only the time that counts. */
export function honestSessions(sessions: readonly Stored<Session>[]): readonly Stored<Session>[] {
  return sessions.map((session) => ({ ...session, activeSeconds: honestSeconds(session) }));
}
