// The two rights of a reader over everything we hold: to have it, and to have it gone.
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";
import type { SentRecord } from "./kept-kinds.ts";

/** How many records one part of the answer holds. */
const RECORDS_IN_PART = 500;

const rows = z.array(z.object({ kind: z.string(), id: z.string(), record: z.string() }));

/** What we hold beside the records. Days are counted from 1970-01-01. */
export interface AboutProfile {
  readonly lastUsedDay: number | undefined;
  /** How much was sent in all, in letters. */
  readonly bytesSent: number;
  /** For each phone that is signed in, the last day on which it is without being used. */
  readonly signedInUntil: readonly number[];
}

/** A part of everything we hold about a reader. */
export interface ProfilePart {
  /** With the first part alone. */
  readonly about: AboutProfile | undefined;
  /** `null` as the record says that it was deleted: the id stays for the other phones, for some months. */
  readonly records: readonly SentRecord[];
  /** Ask with this number for the next part; `undefined` when this was the last. */
  readonly next: number | undefined;
}

/** Returns a part of everything we hold, from the record with this number on. */
export async function readPart(
  database: Database,
  { account }: Reader,
  from: number,
): Promise<ProfilePart> {
  const [answer] = await database.batch([
    database
      .prepare(
        "SELECT kind, id, record FROM profile_record WHERE account = ?1 ORDER BY kind, id LIMIT ?2 OFFSET ?3",
      )
      .bind(account, RECORDS_IN_PART + 1, from),
  ]);
  const found = z.parse(rows, answer?.results);
  return {
    about: from === 0 ? await readAbout(database, account) : undefined,
    records: found
      .slice(0, RECORDS_IN_PART)
      .map(({ kind, id, record }) => ({ kind, id, record: JSON.parse(record) as unknown })),
    next: found.length > RECORDS_IN_PART ? from + RECORDS_IN_PART : undefined,
  };
}

const aboutRow = z.object({
  lastUsedDay: z.nullable(z.number()),
  bytesSent: z.nullable(z.number()),
  signedInUntil: z.string(),
});

async function readAbout(database: Database, account: string): Promise<AboutProfile> {
  const row = await database
    .prepare(
      `SELECT (SELECT last_used_day FROM reader WHERE account = ?1) AS lastUsedDay,
         (SELECT bytes FROM profile_sent WHERE account = ?1) AS bytesSent,
         (SELECT json_group_array(last_day) FROM session WHERE account = ?1) AS signedInUntil`,
    )
    .bind(account)
    .first();
  const { lastUsedDay, bytesSent, signedInUntil } = z.parse(aboutRow, row);
  return {
    lastUsedDay: lastUsedDay ?? undefined,
    bytesSent: bytesSent ?? 0,
    signedInUntil: z.parse(z.array(z.number()), JSON.parse(signedInUntil)),
  };
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Deletes everything about a reader in one step, and signs all phones out. For some weeks the scrambled number alone stays, so
 * that a database that is set back does not bring the profile back (`deleted_reader`). It stays there also when the reader comes back
 * in those weeks: the moment beside it says which profile was meant.
 */
export async function deleteProfile(
  database: Database,
  { account }: Reader,
  now: number,
): Promise<void> {
  await database.batch([
    database
      .prepare(
        "INSERT INTO deleted_reader (account, day, at) VALUES (?1, ?2, ?3) ON CONFLICT (account) DO UPDATE SET day = excluded.day, at = excluded.at",
      )
      .bind(account, Math.floor(now / DAY), now),
    database.prepare("DELETE FROM profile_record WHERE account = ?1").bind(account),
    database.prepare("DELETE FROM profile_sent WHERE account = ?1").bind(account),
    database.prepare("DELETE FROM session WHERE account = ?1").bind(account),
    database.prepare("DELETE FROM reader WHERE account = ?1").bind(account),
  ]);
}
