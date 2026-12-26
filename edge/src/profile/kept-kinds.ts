// What of a reader the server keeps: the kinds, and nothing that is not on this list. Places, highlights and notes join it
// with Pro (docs/DECISIONS.md, P12). A book file, a cover or a key to an AI has no kind here, so none can be sent.
import {
  COMPANION_NAME,
  DAILY_GOAL,
  EARLIER_GROWTH,
  OPENED_FINDS,
  OUTFIT,
  ROOM_THING,
} from "@app/core/companion";
import type { FactKind, RecordKind } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { REWARD } from "@app/core/rewards";
import { FACT, SESSION } from "@app/core/sessions";

const DAY = 24 * 60 * 60 * 1000;
const SECONDS_IN_A_DAY = 24 * 60 * 60;

type AnyKind = RecordKind<unknown> | FactKind<unknown>;

const KEPT_KINDS: ReadonlyMap<string, AnyKind> = new Map(
  [
    SESSION,
    FACT,
    EARLIER_GROWTH,
    BOOK,
    EDITION,
    REWARD,
    OPENED_FINDS,
    OUTFIT,
    ROOM_THING,
    COMPANION_NAME,
    DAILY_GOAL,
  ].map((kind: AnyKind) => [kind.name, kind]),
);

/** A record on its way to the server, or the word that it is gone. */
export interface SentRecord {
  /** The name of the kind, as in `defineRecord` of core.contracts. */
  readonly kind: string;
  readonly id: string;
  /** `null` when the reader has deleted it. */
  readonly record: unknown;
}

/**
 * Says whether the server keeps a record that an app has sent.
 *
 * @remarks
 * A record of a newer app is kept unread, as the phone does it: the server may be older than the app for some minutes. What
 * comes back to a phone is checked there once more.
 *
 * @param now - Milliseconds since 1970.
 */
export function isKept({ kind: name, id, record }: SentRecord, now: number): boolean {
  const kind = KEPT_KINDS.get(name);
  if (kind === undefined) return false;
  if (record === null) return true;
  const checked = kind.check(record);
  if (!checked.ok) return checked.error.code === "RECORD_NEWER" && idOf(record) === id;
  if (idOf(record) !== id) return false;
  if (name !== SESSION.name) return true;
  const session = SESSION.check(record);
  return session.ok && isPossible(session.value, now);
}

function idOf(record: unknown): unknown {
  return typeof record === "object" && record !== null && "id" in record ? record.id : undefined;
}

/**
 * Nobody reads tomorrow, or for more than a day in one day. The day before us covers every time zone and a clock that is a
 * little ahead.
 */
function isPossible(
  {
    startedAt,
    endedAt,
    activeSeconds,
  }: { readonly startedAt: number; readonly endedAt: number; readonly activeSeconds: number },
  now: number,
): boolean {
  return endedAt >= startedAt && endedAt <= now + DAY && activeSeconds <= SECONDS_IN_A_DAY;
}
