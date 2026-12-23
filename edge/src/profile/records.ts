// The records of the profiles in the database. Every function takes the reader and names the account in its SQL: that
// line is what keeps readers apart (docs/ARCHITECTURE.md §10).
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";

/** Names one record among those of one reader. Two readers can have records with the same key. */
export interface RecordKey {
  /** The name of the kind, as in `defineRecord` of core.contracts. */
  readonly kind: string;
  readonly id: string;
}

const storedRow = z.nullable(z.object({ record: z.string() }));

/** Returns a reader's own record as the JSON text that was stored, or `undefined` when this reader has none. */
export async function findRecord(
  database: Database,
  reader: Reader,
  { kind, id }: RecordKey,
): Promise<string | undefined> {
  const row = await database
    .prepare("SELECT record FROM profile_record WHERE account = ?1 AND kind = ?2 AND id = ?3")
    .bind(reader.account, kind, id)
    .first();
  return z.parse(storedRow, row)?.record;
}
