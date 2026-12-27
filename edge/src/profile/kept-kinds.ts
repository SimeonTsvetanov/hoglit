// What of a reader the server keeps: the kinds, and nothing that is not on this list. Places, highlights and notes join it
// with Pro (docs/DECISIONS.md, P12). A book file, a cover or a key to an AI has no kind here, so none can be sent.
import { DAILY_GOAL, EARLIER_GROWTH, OPENED_FINDS, OUTFIT } from "@app/core/companion";
import { isBookNumber, SESSION } from "@app/core/sessions";
import { booksNamedIn, JOIN_RULES } from "@app/core/sync";

const DAY = 24 * 60 * 60 * 1000;
const SECONDS_IN_A_DAY = 24 * 60 * 60;

const RULES = new Map(JOIN_RULES.map((rule) => [rule.kind.name, rule]));

/** A record is some hundred letters long. This is as many as the longest list of authors could need. */
const MOST_LETTERS = 8 * 1024;

/** No reader has more, and an app that counts up to such a number has to come to its end. */
const MOST: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  [EARLIER_GROWTH.name]: { tenths: 100 * 366 * 300, days: 100 * 366 },
  [OPENED_FINDS.name]: { count: 100 * 366 },
  [OUTFIT.name]: { seen: 10_000 },
  [DAILY_GOAL.name]: { minutes: 24 * 60 },
};

/** The kinds that tell which books somebody has. The server keeps them only while the choice of the reader says yes. */
export const BOOK_LIST_KINDS: readonly string[] = JOIN_RULES.filter(
  ({ isBookList }) => isBookList === true,
).map(({ kind }) => kind.name);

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
 * A record of a newer app is refused, although a phone would keep it: nobody could say what is in it, and the privacy page
 * does. So the server is published before the app. What comes back to a phone is checked there once more.
 *
 * @param now - Milliseconds since 1970.
 */
export function isKept({ kind: name, id, record }: SentRecord, now: number): boolean {
  const rule = RULES.get(name);
  if (rule === undefined) return false;
  if (record === null) return true;
  const checked = rule.kind.check(record);
  if (!checked.ok || idOf(record) !== id || !isOfUsualSize(name, record)) return false;
  if (rule.isOfProfile?.(checked.value) === false) return false;
  // The id of a book comes from the bytes of its file and would tell which one it is. An app sends a random number for it.
  if (!booksNamedIn(rule, checked.value).every(isBookNumber)) return false;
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

/** The sum of a deleted history names every session that it stands for, so only the request limits its length. */
function isOfUsualSize(name: string, record: unknown): boolean {
  if (name !== EARLIER_GROWTH.name && JSON.stringify(record).length > MOST_LETTERS) return false;
  const fields = new Map(Object.entries(Object(record) as Record<string, unknown>)); // because the kind has checked that it is an object
  return Object.entries(MOST[name] ?? {}).every(
    ([field, most]) => Number(fields.get(field)) <= most,
  );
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
