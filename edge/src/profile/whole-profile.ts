// The two rights of a reader over everything we hold: to have it, and to have it gone.
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";
import type { SentRecord } from "./kept-kinds.ts";

/** How many records one part of the answer holds. */
const RECORDS_IN_PART = 500;

const rows = z.array(z.object({ kind: z.string(), id: z.string(), record: z.string() }));

/** A part of everything we hold about a reader. */
export interface ProfilePart {
  readonly records: readonly SentRecord[];
  /** Ask with this number for the next part; `undefined` when this was the last. */
  readonly next: number | undefined;
}

/** Returns a part of everything we hold, from the record with this number on. Deleted records are not there any more. */
export async function readPart(
  database: Database,
  { account }: Reader,
  from: number,
): Promise<ProfilePart> {
  const [answer] = await database.batch([
    database
      .prepare(
        "SELECT kind, id, record FROM profile_record WHERE account = ?1 AND record <> 'null' ORDER BY kind, id LIMIT ?2 OFFSET ?3",
      )
      .bind(account, RECORDS_IN_PART + 1, from),
  ]);
  const found = z.parse(rows, answer?.results);
  return {
    records: found
      .slice(0, RECORDS_IN_PART)
      .map(({ kind, id, record }) => ({ kind, id, record: JSON.parse(record) as unknown })),
    next: found.length > RECORDS_IN_PART ? from + RECORDS_IN_PART : undefined,
  };
}

/** Deletes everything about a reader in one step, and signs all phones out. Nothing says afterwards that there was one. */
export async function deleteProfile(database: Database, { account }: Reader): Promise<void> {
  await database.batch([
    database.prepare("DELETE FROM profile_record WHERE account = ?1").bind(account),
    database.prepare("DELETE FROM profile_sent WHERE account = ?1").bind(account),
    database.prepare("DELETE FROM session WHERE account = ?1").bind(account),
    database.prepare("DELETE FROM reader WHERE account = ?1").bind(account),
  ]);
}
