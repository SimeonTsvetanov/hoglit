// How a phone and the server catch up with each other. The phone sends what is new on it and names the last change of the
// server that it has seen; the server answers with what came after that.
//
// The server joins nothing. It takes a record only from a phone that has seen the one it replaces. Any other phone gets
// the newer one with the answer, joins the two by the rules of the app, and sends the result. So no rule of the app is
// written twice, and two phones can never undo each other unseen.
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";
import { isKept, type SentRecord, withoutTheRest } from "./kept-kinds.ts";
import type { RecordKey } from "./records.ts";

/** How many records go into one answer. The phone asks again until it has all. */
export const RECORDS_IN_ANSWER = 500;

/** All that one reader may send, in letters of JSON. All records of a busy year were measured at less than 1 MB. */
export const MOST_BYTES_SENT = 50 * 1024 * 1024;

const DAY = 24 * 60 * 60 * 1000;

/** What a phone says. */
export interface Exchange {
  /** The number of the last change that this phone has seen; 0 when it has seen none. */
  readonly since: number;
  readonly records: readonly SentRecord[];
}

/** What the server answers. */
export interface Exchanged {
  /** What has changed after `since`, the oldest change first. */
  readonly records: readonly SentRecord[];
  /** The phone has seen everything up to here, also its own records. It names this number the next time. */
  readonly upTo: number;
  /** There is more: ask again at once. */
  readonly hasMore: boolean;
  /** What the server does not take, such as a day in the future. The phone keeps it, and may offer it again after an update. */
  readonly refused: readonly RecordKey[];
}

const changedRows = z.array(
  z.object({ kind: z.string(), id: z.string(), record: z.string(), change: z.number() }),
);
const lastRows = z.array(z.object({ last: z.number() }));
const sentRow = z.nullable(z.object({ bytes: z.number() }));

/**
 * Exchanges records with one phone of a reader, all in one step.
 *
 * @returns the answer, or `undefined` when this reader has sent more than anybody can read.
 */
export async function exchange(
  { since, records }: Exchange,
  {
    reader,
    database,
    now,
  }: { readonly reader: Reader; readonly database: Database; readonly now: number },
): Promise<Exchanged | undefined> {
  const isGood = (one: SentRecord): boolean => isKept(one, now);
  const sent = JSON.stringify(
    records.filter(isGood).map((one) => ({ ...one, record: JSON.stringify(withoutTheRest(one)) })),
  );
  if (await isFull(database, reader)) return undefined;
  const { account } = reader;
  const [newer, , , last] = await database.batch([
    database
      .prepare(
        "SELECT kind, id, record, change FROM profile_record WHERE account = ?1 AND change > ?2 ORDER BY change LIMIT ?3",
      )
      .bind(account, since, RECORDS_IN_ANSWER + 1),
    database.prepare(TAKE).bind(account, sent, since, Math.floor(now / DAY)),
    database.prepare(COUNT_BYTES).bind(account, records.length === 0 ? 0 : sent.length),
    database
      .prepare("SELECT coalesce(max(change), 0) AS last FROM profile_record WHERE account = ?1")
      .bind(account),
  ]);
  const found = z.parse(changedRows, newer?.results);
  const given = found.slice(0, RECORDS_IN_ANSWER);
  const hasMore = found.length > given.length;
  return {
    records: given.map(({ kind, id, record }) => ({
      kind,
      id,
      record: JSON.parse(record) as unknown,
    })),
    // While there is more, the phone has seen only what is in this answer.
    upTo: hasMore
      ? (given.at(-1)?.change ?? since)
      : (z.parse(lastRows, last?.results)[0]?.last ?? 0),
    hasMore,
    refused: records.filter((one) => !isGood(one)).map(({ kind, id }) => ({ kind, id })),
  };
}

/**
 * Stores what was sent, each record with the next number. A record that has changed after `?3` stays: this phone has not
 * seen it yet.
 */
const TAKE = `
  INSERT INTO profile_record (account, kind, id, record, change, deleted_day)
  SELECT ?1, value ->> 'kind', value ->> 'id', value ->> 'record',
    key + 1 + (SELECT coalesce(max(change), 0) FROM profile_record WHERE account = ?1),
    CASE WHEN value ->> 'record' = 'null' THEN ?4 END
  FROM json_each(?2) WHERE true
  ON CONFLICT (account, kind, id) DO UPDATE SET record = excluded.record, change = excluded.change, deleted_day = excluded.deleted_day
  WHERE profile_record.change <= ?3`;

const COUNT_BYTES = `
  INSERT INTO profile_sent (account, bytes) SELECT ?1, ?2 WHERE ?2 > 0
  ON CONFLICT (account) DO UPDATE SET bytes = bytes + excluded.bytes`;

async function isFull(database: Database, { account }: Reader): Promise<boolean> {
  const query = database.prepare("SELECT bytes FROM profile_sent WHERE account = ?1").bind(account);
  return (z.parse(sentRow, await query.first())?.bytes ?? 0) > MOST_BYTES_SENT;
}
