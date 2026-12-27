// How a phone and the server catch up with each other. The phone sends what is new on it and names the last change of the
// server that it has seen; the server answers with what came after that.
//
// The server joins nothing. It takes a record only from a phone that has seen the one it replaces. Any other phone gets
// the newer one with the answer, joins the two by the rules of the app, and sends the result. So no rule of the app is
// written twice, and two phones can never undo each other unseen.
import { BOOK_LIST_CHOICE } from "@app/core/sync";
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";
import { BOOK_LIST_KINDS, isKept, type SentRecord, withoutTheRest } from "./kept-kinds.ts";
import type { RecordKey } from "./records.ts";

/** How many records go into one answer. The phone asks again until it has all. */
export const RECORDS_IN_ANSWER = 500;

/** All that one reader may send, in letters of JSON. All records of a busy year were measured at less than 1 MB. */
export const MOST_BYTES_SENT = 50 * 1024 * 1024;

/**
 * As many records as one reader may send in a day. A phone with years of reading needs fewer for its first time. All readers together
 * share what the database may write in a day: 100,000 rows, and a record is up to four of them.
 */
export const RECORDS_IN_A_DAY = 5_000;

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
const sentRow = z.nullable(z.object({ bytes: z.number(), today: z.number() }));

/** Why nothing was exchanged: this reader has sent more than anybody can read, or as much as one day may hold. */
export type TooMuch = "PROFILE_FULL" | "ENOUGH_FOR_TODAY";

/** Exchanges records with one phone of a reader, all in one step. Nothing is stored of a reader whose profile is gone by then. */
export async function exchange(
  { since, records }: Exchange,
  {
    reader,
    database,
    now,
  }: { readonly reader: Reader; readonly database: Database; readonly now: number },
): Promise<Exchanged | TooMuch> {
  const isGood = (one: SentRecord): boolean => isKept(one, now);
  const good = records.filter(isGood);
  const isChoice = ({ kind }: SentRecord): boolean => kind === BOOK_LIST_CHOICE.name;
  // The choice of the reader goes in before the books that it lets in.
  const choices = asRows(good.filter(isChoice));
  const others = asRows(good.filter((one) => !isChoice(one)));
  const { account } = reader;
  const today = Math.floor(now / DAY);
  const tooMuch = await findTooMuch(database, { account, today, more: records.length });
  if (tooMuch !== undefined) return tooMuch;
  const list = JSON.stringify(BOOK_LIST_KINDS);
  const [newer, , , , , last] = await database.batch([
    database
      .prepare(
        "SELECT kind, id, record, change FROM profile_record WHERE account = ?1 AND change > ?2 ORDER BY change LIMIT ?3",
      )
      .bind(account, since, RECORDS_IN_ANSWER + 1),
    database.prepare(TAKE).bind(account, choices, since, today, list),
    database.prepare(TAKE).bind(account, others, since, today, list),
    database.prepare(FORGET_BOOK_LIST).bind(account, list),
    database
      .prepare(COUNT_BYTES)
      .bind(
        account,
        records.length === 0 ? 0 : choices.length + others.length,
        today,
        records.length,
      ),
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

/** Writes records as the list that {@link TAKE} reads. */
const asRows = (records: readonly SentRecord[]): string =>
  JSON.stringify(records.map((one) => ({ ...one, record: JSON.stringify(withoutTheRest(one)) })));

/**
 * Stores what was sent, each record with the next number. A record that has changed after `?3` stays: this phone has not
 * seen it yet. What belongs to the list of books, `?5`, comes in only while the reader has chosen that. The word that a record is
 * gone is kept only of one that was here. And the profile has to be there: it may have been deleted since the phone was recognised.
 */
const TAKE = `
  INSERT INTO profile_record (account, kind, id, record, change, deleted_day)
  SELECT ?1, sent.value ->> 'kind', sent.value ->> 'id', sent.value ->> 'record',
    sent.key + 1 + (SELECT coalesce(max(change), 0) FROM profile_record WHERE account = ?1),
    CASE WHEN sent.value ->> 'record' = 'null' THEN ?4 END
  FROM json_each(?2) AS sent
  WHERE EXISTS (SELECT 1 FROM reader WHERE account = ?1)
    AND (sent.value ->> 'kind' NOT IN (SELECT value FROM json_each(?5)) OR EXISTS (
      SELECT 1 FROM profile_record WHERE account = ?1 AND kind = 'bookListChoice' AND record ->> 'isKept' = 1))
    AND (sent.value ->> 'record' <> 'null' OR EXISTS (
      SELECT 1 FROM profile_record WHERE account = ?1 AND kind = sent.value ->> 'kind' AND id = sent.value ->> 'id'))
  ON CONFLICT (account, kind, id) DO UPDATE SET record = excluded.record, change = excluded.change, deleted_day = excluded.deleted_day
  WHERE profile_record.change <= ?3`;

/**
 * Takes the list of books away as soon as the reader no longer lets us keep it. No mark of a deletion stays: another phone would
 * follow it and take its books off the shelf.
 */
const FORGET_BOOK_LIST = `
  DELETE FROM profile_record WHERE account = ?1 AND kind IN (SELECT value FROM json_each(?2)) AND NOT EXISTS (
    SELECT 1 FROM profile_record WHERE account = ?1 AND kind = 'bookListChoice' AND record ->> 'isKept' = 1)`;

const COUNT_BYTES = `
  INSERT INTO profile_sent (account, bytes, day, day_records) SELECT ?1, ?2, ?3, ?4
  WHERE ?2 > 0 AND EXISTS (SELECT 1 FROM reader WHERE account = ?1)
  ON CONFLICT (account) DO UPDATE SET bytes = bytes + excluded.bytes, day = excluded.day,
    day_records = excluded.day_records + CASE WHEN day = excluded.day THEN day_records ELSE 0 END`;

/** Looks whether this reader may send `more` records today. Who only asks what is new is never refused for the number. */
async function findTooMuch(
  database: Database,
  {
    account,
    today,
    more,
  }: { readonly account: string; readonly today: number; readonly more: number },
): Promise<TooMuch | undefined> {
  const query = database
    .prepare(
      "SELECT bytes, CASE WHEN day = ?2 THEN day_records ELSE 0 END AS today FROM profile_sent WHERE account = ?1",
    )
    .bind(account, today);
  const sent = z.parse(sentRow, await query.first()) ?? { bytes: 0, today: 0 };
  if (sent.bytes > MOST_BYTES_SENT) return "PROFILE_FULL";
  return more > 0 && sent.today + more > RECORDS_IN_A_DAY ? "ENOUGH_FOR_TODAY" : undefined;
}
