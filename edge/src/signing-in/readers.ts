// Who may have a profile. Sign-in opens to few first, and the server alone decides that: an app can be changed by whoever has it.
import * as z from "zod/mini";
import type { Database } from "../database.ts";
import type { Reader } from "../sign-in.ts";

const DAY = 24 * 60 * 60 * 1000;
const admittedRow = z.nullable(z.object({ account: z.string() }));

/** What admitting a reader needs. */
interface AdmittingTools {
  readonly database: Database;
  /** The time in milliseconds. */
  readonly now: number;
  /** How many readers there may be. */
  readonly mostReaders: number;
}

/**
 * Lets a reader in who has a profile, or a new one while there is room.
 *
 * It is one statement, so two who come at the same moment cannot both get the last place.
 *
 * @returns `false` when all places are taken. Nothing is stored about that reader then.
 */
export async function admitReader(
  { account }: Reader,
  { database, now, mostReaders }: AdmittingTools,
): Promise<boolean> {
  const row = await database
    .prepare(
      `INSERT INTO reader (account, last_used_day) SELECT ?1, ?2
       WHERE (SELECT count(*) FROM reader WHERE account <> ?1) < ?3 OR EXISTS (SELECT 1 FROM reader WHERE account = ?1)
       ON CONFLICT (account) DO UPDATE SET last_used_day = excluded.last_used_day
       RETURNING account`,
    )
    .bind(account, Math.floor(now / DAY), mostReaders)
    .first();
  return z.parse(admittedRow, row) !== null;
}
