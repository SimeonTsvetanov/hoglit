// What of a reader the server keeps: the kinds, and nothing that is not on this list. Places, highlights and notes join it
// with Pro (docs/DECISIONS.md, P12). A book file, a cover or a key to an AI has no kind here, so none can be sent.
import { SESSION } from "@app/core/sessions";
import { JOIN_RULES } from "@app/core/sync";

const DAY = 24 * 60 * 60 * 1000;
const SECONDS_IN_A_DAY = 24 * 60 * 60;

const RULES = new Map(JOIN_RULES.map((rule) => [rule.kind.name, rule]));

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
  const kind = RULES.get(name)?.kind;
  if (kind === undefined) return false;
  if (record === null) return true;
  const checked = kind.check(record);
  if (!checked.ok) return checked.error.code === "RECORD_NEWER" && idOf(record) === id;
  if (idOf(record) !== id) return false;
  if (name !== SESSION.name) return true;
  const session = SESSION.check(record);
  return session.ok && isPossible(session.value, now);
}

/**
 * Takes out what the server never keeps, such as the words of a book. An app does it before it sends. An older or a changed app may
 * not, and the promise is ours.
 */
export function withoutTheRest({ kind: name, record }: SentRecord): unknown {
  const rule = RULES.get(name);
  const checked = rule?.kind.check(record);
  return checked?.ok === true && rule?.strip ? rule.strip(checked.value) : record;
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
